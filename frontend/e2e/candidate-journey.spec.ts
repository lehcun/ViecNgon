import { expect, test, type Route } from "@playwright/test";
import { mockAuthSession } from "./helpers/mockAuth";
import {
  createMockCandidateProfile,
  MOCK_CANDIDATE_USER,
} from "./helpers/mockCandidateData";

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

const LOW_COMPLETION_PROFILE = createMockCandidateProfile({
  aboutMe: "",
  experiences: [],
  educations: [],
  portfolios: [],
  certificates: [],
  skills: [{ skillId: "sk-1", skillName: "Next.js", level: null }],
  openToWork: false,
  uploadedCvs: [
    {
      id: "cv-upload-1",
      fileName: "CV_Uploaded.pdf",
      fileUrl: "https://cdn.viecngon.vn/cv/uploaded.pdf",
      uploadedAt: "2026-12-01T08:00:00.000Z",
      source: "UPLOAD",
    },
    {
      id: "cv-gen-1",
      fileName: "CV_Generated.pdf",
      fileUrl: "https://cdn.viecngon.vn/cv/generated.pdf",
      uploadedAt: "2026-12-02T08:00:00.000Z",
      source: "GENERATED",
    },
  ],
  defaultCvFileId: "cv-upload-1",
  defaultCvFile: {
    id: "cv-upload-1",
    fileName: "CV_Uploaded.pdf",
    fileUrl: "https://cdn.viecngon.vn/cv/uploaded.pdf",
    uploadedAt: new Date("2026-12-01T08:00:00.000Z"),
  },
});

test.describe("Luồng B: Hành trình Ứng viên & Thư viện CV", () => {
  test("Simple: /cv/personalCV quản lý thư viện CV (x/5, đặt mặc định) & sidebar Open-to-Work bị khóa khi hồ sơ < 70%", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, MOCK_CANDIDATE_USER);

    let defaultCvId = "cv-upload-1";
    await page.route("**/candidate/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...LOW_COMPLETION_PROFILE,
          defaultCvFileId: defaultCvId,
        }),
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

    let patchedDefaultId: string | null = null;
    await page.route("**/candidate/cv-files/*/default", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      patchedDefaultId = route.request().url().split("/cv-files/")[1].split("/")[0];
      defaultCvId = patchedDefaultId;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Đã đặt làm CV mặc định" }),
      });
    });

    await page.goto("/cv/personalCV");

    await expect(
      page.getByRole("heading", { name: "Thư viện CV của tôi (2/5)" }),
    ).toBeVisible();
    await expect(page.getByText("PDF tải lên")).toBeVisible();
    await expect(page.getByText("Tạo từ mẫu")).toBeVisible();
    await expect(page.getByText("Mặc định", { exact: true })).toBeVisible();

    const openToWorkSwitch = page.getByRole("switch", {
      name: "Cho phép NTD tìm CV",
    });
    await expect(openToWorkSwitch).toBeDisabled();

    await page.getByRole("button", { name: "Đặt mặc định" }).click();
    await expect.poll(() => patchedDefaultId).toBe("cv-gen-1");
    expect(errors).toEqual([]);
  });

  test("Medium: /cv-profile thêm kỹ năng & ngoại ngữ, lưu việc từ trang chi tiết, và 3 tab /my-jobs/applied", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, MOCK_CANDIDATE_USER);

    const profileState = createMockCandidateProfile({
      skills: [{ skillId: "sk-1", skillName: "Next.js", level: "Senior" }],
      languages: [
        { id: "lang-1", name: "Tiếng Anh", proficiency: "IELTS 7.0" },
      ],
    });

    await page.route("**/candidate/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(profileState),
      });
    });

    await page.route("**/skill/all", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: "sk-1", name: "Next.js" },
          { id: "sk-docker", name: "Docker" },
        ]),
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

    let putSkillsPayload: Record<string, unknown> | null = null;
    await page.route("**/candidate/skills", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      putSkillsPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { skillId: "sk-1", skillName: "Next.js", level: "Senior" },
          { skillId: "sk-docker", skillName: "Docker", level: null },
        ]),
      });
    });

    let postLangPayload: Record<string, unknown> | null = null;
    await page.route("**/candidate/languages", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      postLangPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: "lang-2",
          name: "Tiếng Nhật",
          proficiency: "JLPT N2",
        }),
      });
    });

    await page.goto("/cv-profile");
    await page.getByRole("button", { name: "Quản lý kỹ năng" }).click();
    const skillDialog = page.getByRole("dialog", {
      name: "Quản lý kỹ năng chuyên môn",
    });
    await skillDialog.getByLabel("Tên kỹ năng").fill("Docker");
    await skillDialog.getByLabel("Tên kỹ năng").press("Enter");
    await skillDialog.getByRole("button", { name: "Lưu kỹ năng" }).click();

    await expect.poll(() => putSkillsPayload).toMatchObject({
      skills: expect.arrayContaining([
        expect.objectContaining({ name: "Docker" }),
      ]),
    });

    await page
      .locator("#languages-section")
      .getByRole("button", { name: "Thêm mới" })
      .click();
    const langDialog = page.getByRole("dialog", { name: "Thêm ngoại ngữ" });
    await langDialog.getByRole("button", { name: "Tiếng Nhật" }).click();
    await langDialog.getByLabel(/Trình độ/i).fill("JLPT N2");
    await langDialog.getByRole("button", { name: "Lưu ngoại ngữ" }).click();

    await expect.poll(() => postLangPayload).toMatchObject({
      name: "Tiếng Nhật",
      proficiency: "JLPT N2",
    });

    // Save job on job detail
    await page.route("**/job/senior-nextjs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "job-save-1",
          title: "Senior Next.js Developer",
          slug: "senior-nextjs",
          salaryDisplay: "40 triệu",
          location: "TP.HCM",
          workModel: "Hybrid",
          skills: ["Next.js"],
          description: "<p>Mô tả</p>",
          company: { name: "FPT Software", slug: "fpt-software" },
        }),
      });
    });
    await page.route("**/job/senior-nextjs/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/candidate/saved-jobs/ids", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    let toggledJobId: string | null = null;
    await page.route("**/candidate/saved-jobs/*/toggle", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      toggledJobId = route.request().url().split("/saved-jobs/")[1].split("/")[0];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ saved: true, message: "Đã lưu việc làm" }),
      });
    });

    await page.goto("/jobs/senior-nextjs");
    await page.getByRole("button", { name: "Lưu việc làm" }).click();
    await expect.poll(() => toggledJobId).toBe("job-save-1");

    // 3 tabs on /my-jobs/applied
    await page.route("**/candidate/applied-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/candidate/saved-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            savedAt: "2026-12-05T08:00:00.000Z",
            isActive: true,
            job: {
              id: "job-save-1",
              title: "Senior Next.js Developer",
              slug: "senior-nextjs",
              salaryDisplay: "40 triệu",
              location: "TP.HCM",
              company: { name: "FPT Software", slug: "fpt-software" },
            },
          },
        ]),
      });
    });
    await page.route("**/candidate/followed-companies", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            companyId: "ct-fpt",
            name: "FPT Software",
            slug: "fpt-software",
            logo: null,
            city: "Hà Nội",
            activeJobCount: 5,
            followedAt: "2026-12-01T08:00:00.000Z",
          },
        ]),
      });
    });

    await page.goto("/my-jobs/applied?tab=saved");
    await expect(page.getByText("Senior Next.js Developer")).toBeVisible();

    await page.goto("/my-jobs/applied?tab=followed");
    await expect(page.getByText("FPT Software")).toBeVisible();
    await expect(page.getByText("5 việc làm đang tuyển")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Complex: Apply PDF UPLOAD với hồ sơ < 70%, Rút đơn (Withdraw) & Phản hồi lịch phỏng vấn 2 chiều", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, MOCK_CANDIDATE_USER);

    await page.route("**/candidate/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(LOW_COMPLETION_PROFILE),
      });
    });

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
        body: JSON.stringify({ matchScore: 80 }),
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
    await page.route("**/candidate/saved-jobs*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/candidate/followed-companies", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    let applyBody: Record<string, unknown> | null = null;
    await page.route("**/candidate/applications", async (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      if (route.request().method() === "POST") {
        applyBody = route.request().postDataJSON() as Record<string, unknown>;
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ data: { maDon: "app-upload-ok" } }),
        });
      }
      return route.continue();
    });

    await page.goto("/job-it/senior-nextjs/job_applications");

    await expect(
      page.getByRole("radio", { name: "Chọn CV CV_Uploaded.pdf" }),
    ).toBeEnabled();
    await expect(
      page.getByRole("radio", { name: "Chọn CV CV_Generated.pdf" }),
    ).toBeDisabled();

    await page.getByRole("button", { name: "Nộp đơn ứng tuyển" }).click();
    await expect.poll(() => applyBody).toMatchObject({
      maCongViec: "job-101",
      maCvFile: "cv-upload-1",
      fileCvUrl: "https://cdn.viecngon.vn/cv/uploaded.pdf",
    });

    // Now test withdraw & 2-way interview response on /my-jobs/applied
    let app1Status = "CHO_DUYET";
    let app1CanWithdraw = true;
    let ivStatus = "Đã lên lịch";

    await page.route("**/candidate/applied-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            applicationId: "app-withdraw-1",
            appliedDate: "2026-12-05T08:00:00.000Z",
            applicationStatus: app1Status,
            canWithdraw: app1CanWithdraw,
            withdrawReason:
              app1Status === "DA_RUT" ? "Nhận offer khác" : null,
            cvUrl: "https://cdn.viecngon.vn/cv/uploaded.pdf",
            job: {
              id: "job-101",
              title: "Senior Next.js Developer",
              slug: "senior-nextjs",
              location: "TP.HCM",
              workModel: "Hybrid",
              salaryDisplay: "40 triệu",
              status: "DA_DUYET",
              deadline: null,
              company: { name: "VNG Corp", logo: null, slug: "vng-corp" },
            },
          },
          {
            applicationId: "app-iv-1",
            appliedDate: "2026-12-04T08:00:00.000Z",
            applicationStatus: "PHONG_VAN",
            canWithdraw: false,
            cvUrl: "https://cdn.viecngon.vn/cv/uploaded.pdf",
            interviews: [
              {
                id: "iv-1",
                scheduledAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
                mode: "ONLINE",
                location: null,
                meetingLink: "https://meet.google.com/vng-tech-round1",
                note: "Phỏng vấn kỹ thuật vòng 1",
                status: ivStatus,
              },
            ],
            job: {
              id: "job-102",
              title: "Backend NestJS Engineer",
              slug: "backend-nestjs",
              location: "TP.HCM",
              workModel: "Remote",
              salaryDisplay: "35 triệu",
              status: "DA_DUYET",
              deadline: null,
              company: { name: "MoMo", logo: null, slug: "momo" },
            },
          },
        ]),
      });
    });

    await page.route("**/candidate/applications/app-withdraw-1/withdraw", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      app1Status = "DA_RUT";
      app1CanWithdraw = false;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ applicationStatus: "DA_RUT" }),
      });
    });

    let respondPayload: Record<string, unknown> | null = null;
    await page.route(
      "**/candidate/applications/app-iv-1/interviews/iv-1/respond",
      (route) => {
        if (isFrontendNextRequest(route)) return route.continue();
        respondPayload = route.request().postDataJSON() as Record<
          string,
          unknown
        >;
        ivStatus = "DA_XAC_NHAN";
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ status: "DA_XAC_NHAN" }),
        });
      },
    );

    await page.goto("/my-jobs/applied");
    const firstCard = page
      .locator("article")
      .filter({ hasText: "Senior Next.js Developer" });
    await firstCard.getByRole("button", { name: "Rút đơn" }).click();
    const withdrawDialog = page.getByRole("dialog", {
      name: "Xác nhận rút đơn ứng tuyển",
    });
    await withdrawDialog.locator("#withdraw-reason").fill("Nhận offer khác");
    await withdrawDialog
      .getByRole("button", { name: "Xác nhận rút đơn" })
      .click();
    await expect(firstCard.getByText("Đã rút đơn")).toBeVisible();

    const ivCard = page
      .locator("article")
      .filter({ hasText: "Backend NestJS Engineer" });
    await ivCard.getByRole("button", { name: /Xem tiến trình/i }).click();
    await expect(
      ivCard.getByRole("link", { name: /Thêm vào Google Calendar/i }),
    ).toBeVisible();

    // Validation when DECLINE reason missing
    await ivCard.getByRole("button", { name: "Từ chối phỏng vấn" }).click();
    await ivCard.getByRole("button", { name: "Xác nhận từ chối" }).click();
    await expect(
      ivCard.getByText("Vui lòng nhập lý do từ chối phỏng vấn."),
    ).toBeVisible();

    // Confirm participation
    await ivCard.getByRole("button", { name: "Xác nhận tham gia" }).click();
    await expect.poll(() => respondPayload).toEqual({ action: "CONFIRM" });
    await expect(ivCard.getByText("Đã xác nhận tham gia")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
