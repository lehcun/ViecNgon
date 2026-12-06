import { expect, test, type Route } from "@playwright/test";
import { mockAuthSession } from "./helpers/mockAuth";
import {
  createMockCandidateProfile,
  MOCK_CANDIDATE_USER,
} from "./helpers/mockCandidateData";
import {
  createMockRecruiterProfile,
  EMPLOYER_AUTH_USER,
} from "./helpers/mockEmployerAndAdminData";

function isFrontendNextRequest(route: Route): boolean {
  const req = route.request();
  const url = req.url();
  return (
    req.resourceType() === "document" ||
    Boolean(req.headers()["rsc"]) ||
    url.includes(":3100/") ||
    url.includes(":3000/")
  );
}

const MISMATCH_RESULT = {
  status: "MISMATCH" as const,
  mismatches: [
    {
      field: "fullName" as const,
      label: "Họ và tên",
      profileValue: "Nguyễn Văn An",
      cvValue: "TRAN MINH BAO — Senior Backend Engineer",
    },
    {
      field: "email" as const,
      label: "Email",
      profileValue: "an.nguyen@gmail.com",
      cvValue: "baotran.dev@gmail.com",
    },
  ],
};

test.describe("CV Identity Mismatch & Employer Reference Check", () => {
  test("Ứng viên thấy cảnh báo và phải xác nhận khi CV lệch hồ sơ; HR thấy badge và bảng đối chiếu Reference Check", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    // 1. Candidate side: CV Library badge + Apply confirmation gate
    await mockAuthSession(page, MOCK_CANDIDATE_USER);

    const mismatchedProfile = createMockCandidateProfile({
      candidateName: "Nguyễn Văn An",
      defaultCvFileId: "cv-mismatch-1",
      uploadedCvs: [
        {
          id: "cv-mismatch-1",
          fileName: "CV_TranMinhBao.pdf",
          fileUrl: "https://cdn.viecngon.vn/cv/tran-minh-bao.pdf",
          uploadedAt: "2026-12-06T08:00:00.000Z",
          source: "UPLOAD",
          identityCheck: MISMATCH_RESULT,
        },
      ],
    });

    await page.route("**/candidate/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mismatchedProfile),
      });
    });

    await page.route("**/notifications*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const url = route.request().url();
      if (url.includes("unread-count")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ count: 0 }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [],
          total: 0,
          allCount: 0,
          unreadCount: 0,
          readCount: 0,
          page: 1,
          limit: 50,
          totalPages: 1,
        }),
      });
    });

    await page.goto("/cv/personalCV");
    await expect(page.getByText("Thông tin CV khác hồ sơ")).toBeVisible();

    await page.route("**/job/senior-nextjs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "job-101",
          title: "Senior Next.js Developer",
          slug: "senior-nextjs",
          salaryDisplay: "40 triệu",
          company: { name: "VNG Corp", slug: "vng-corp" },
        }),
      });
    });
    await page.route("**/jobs/job-101/match-preview", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ matchScore: 76 }),
      });
    });

    let applySubmitted = false;
    await page.route("**/candidate/applications", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      if (route.request().method() === "POST") {
        applySubmitted = true;
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ data: { maDon: "app-mismatch-1" } }),
        });
      }
      return route.continue();
    });
    await page.route("**/candidate/applied-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/candidate/saved-jobs*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/candidate/followed-companies", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.goto("/job-it/senior-nextjs/job_applications");
    await expect(
      page.getByText("Thông tin trong CV khác với hồ sơ tài khoản ViecNgon"),
    ).toBeVisible();
    await expect(page.getByText("baotran.dev@gmail.com")).toBeVisible();

    const submitBtn = page.getByRole("button", { name: "Nộp đơn ứng tuyển" });
    await expect(submitBtn).toBeDisabled();

    await page
      .getByLabel("Tôi xác nhận CV này là của tôi và vẫn muốn nộp đơn")
      .check();
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();
    await expect.poll(() => applySubmitted).toBe(true);

    // 2. Employer side: List badge + Detail Reference Check card
    await mockAuthSession(page, EMPLOYER_AUTH_USER);

    await page.route("**/recruiter/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...createMockRecruiterProfile(),
          companyRole: "OWNER",
        }),
      });
    });
    await page.route("**/campaigns/my-campaigns", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/applications/employer**", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const parsed = new URL(route.request().url());
      if (parsed.pathname.endsWith("/app-mismatch-1")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            applicationId: "app-mismatch-1",
            appliedAt: "2026-12-06T08:30:00.000Z",
            status: "CHO_DUYET",
            coverLetter: "Xin ứng tuyển.",
            cvUrl: "https://cdn.viecngon.vn/cv/tran-minh-bao.pdf",
            identityCheck: MISMATCH_RESULT,
            isOwnedByCurrentHr: true,
            jobId: "job-101",
            jobTitle: "Senior Next.js Developer",
            companyName: "VNG Corp",
            candidateId: "cand-1",
            candidateName: "Nguyễn Văn An",
            avatarUrl: null,
            profession: "Software Engineer",
            aboutMe: null,
            contact: {
              email: "an.nguyen@gmail.com",
              phoneNumber: "0987654321",
              address: "TP.HCM",
            },
            skills: [],
            experiences: [],
            educations: [],
            interviews: [],
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            applicationId: "app-mismatch-1",
            candidateId: "cand-1",
            candidateName: "Nguyễn Văn An",
            avatarUrl: null,
            contactEmail: "an.nguyen@gmail.com",
            jobId: "job-101",
            jobTitle: "Senior Next.js Developer",
            jobStatus: "DA_DUYET",
            isJobActive: true,
            appliedAt: "2026-12-06T08:30:00.000Z",
            status: "CHO_DUYET",
            cvUrl: "https://cdn.viecngon.vn/cv/tran-minh-bao.pdf",
            aiMatchScore: 76,
            isOwnedByCurrentHr: true,
            identityCheck: MISMATCH_RESULT,
          },
        ]),
      });
    });
    await page.route("**/employer/applications/app-mismatch-1/ai-analysis*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ analyzed: false }),
      });
    });

    await page.goto("/applications");
    await expect(page.getByText("Cần xác minh danh tính")).toBeVisible();

    await page.goto("/applications/app-mismatch-1");
    await expect(
      page.getByRole("heading", {
        name: "Cần xác minh danh tính (Reference Check)",
      }),
    ).toBeVisible();
    await expect(page.getByText("an.nguyen@gmail.com").first()).toBeVisible();
    await expect(page.getByText("baotran.dev@gmail.com")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
