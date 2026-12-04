import { test, expect, type Page } from "@playwright/test";
import type { ApplicationItem, EmployerCompanyRole } from "@viecngon/types";
import { mockAuthSession } from "./helpers/mockAuth";

async function mockEmployerSessionAndProfile(
  page: Page,
  companyRole: EmployerCompanyRole,
  hrName = "Trần Hoàng Owner",
) {
  await mockAuthSession(page, {
    id: companyRole === "OWNER" ? "tk-owner-1" : "tk-hr-1",
    name: hrName,
    email: companyRole === "OWNER" ? "owner@vn.vn" : "hr@vn.vn",
    role: "NHATUYENDUNG",
  });

  await page.route("**/recruiter/profile", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recruiterId: companyRole === "OWNER" ? "hr-owner" : "hr-1",
        accountId: companyRole === "OWNER" ? "tk-owner-1" : "tk-hr-1",
        companyId: "ct-1",
        companyRole,
        account: {
          email: companyRole === "OWNER" ? "owner@vn.vn" : "hr@vn.vn",
          userName: hrName,
          phoneNumber: "0901234567",
        },
        company: {
          name: "FPT Software",
          legalName: "FPT Software",
          slug: "fpt-software",
          description: "IT",
          logo: null,
          website: "https://fptsoftware.com",
          address: "Hà Nội",
          city: "Hà Nội",
          industry: "Phần mềm",
          size: "1000+",
        },
        statistics: { totalJobs: 3, totalViews: 100, totalApplications: 4 },
        recentApplicants: [],
        jobs: { count: 3, list: [] },
      }),
    }),
  );

  await page.route("**/campaigns/my-campaigns", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    }),
  );

  await page.route("**/notifications*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], unreadCount: 0 }),
    }),
  );
}

function buildAppsFixture(): ApplicationItem[] {
  return [
    {
      applicationId: "app-1",
      candidateId: "uv-1",
      candidateName: "Nguyễn Minh Tuấn",
      avatarUrl: null,
      contactEmail: "tuan@gmail.com",
      jobId: "job-be",
      jobTitle: "Senior Backend Engineer (NestJS)",
      jobStatus: "DANG_TUYEN",
      isJobActive: true,
      appliedAt: "2026-12-04T04:00:00.000Z",
      status: "CHO_DUYET",
      cvUrl: "https://res.cloudinary.com/demo/cv-tuan.pdf",
      aiMatchScore: 92,
      graduationStatus: "CHUA_TOT_NGHIEP",
      educationLabel: "ĐH Bách Khoa • KTPM",
      skills: ["NestJS", "TypeScript"],
      todayInterview: null,
      ownerHrId: "hr-owner",
      ownerHrName: "Trần Hoàng Owner",
      isOwnedByCurrentHr: true,
    },
    {
      applicationId: "app-2",
      candidateId: "uv-2",
      candidateName: "Trần Thu Hà",
      avatarUrl: null,
      contactEmail: "ha@gmail.com",
      jobId: "job-fe",
      jobTitle: "Frontend Developer (Next.js)",
      jobStatus: "DANG_TUYEN",
      isJobActive: true,
      appliedAt: "2026-12-04T02:00:00.000Z",
      status: "PHONG_VAN",
      cvUrl: "https://res.cloudinary.com/demo/cv-ha.pdf",
      aiMatchScore: 84,
      graduationStatus: "DA_TOT_NGHIEP",
      educationLabel: "ĐH FPT • CNTT",
      skills: ["Next.js", "React"],
      todayInterview: {
        time: "14:00",
        isOnline: true,
        linkMeeting: "https://meet.google.com/abc",
      },
      ownerHrId: "hr-owner",
      ownerHrName: "Trần Hoàng Owner",
      isOwnedByCurrentHr: true,
    },
    {
      applicationId: "app-3",
      candidateId: "uv-3",
      candidateName: "Lê Hoàng Nam",
      avatarUrl: null,
      contactEmail: "nam@gmail.com",
      jobId: "job-qa",
      jobTitle: "QA Automation Engineer",
      jobStatus: "DANG_TUYEN",
      isJobActive: true,
      appliedAt: "2026-12-03T10:00:00.000Z",
      status: "CHO_DUYET",
      cvUrl: null,
      aiMatchScore: 76,
      graduationStatus: "CHUA_CAP_NHAT",
      educationLabel: null,
      skills: ["Playwright"],
      todayInterview: null,
      ownerHrId: "hr-other",
      ownerHrName: "Lê Thảo HR",
      isOwnedByCurrentHr: false,
    },
    {
      applicationId: "app-archived",
      candidateId: "uv-4",
      candidateName: "Phạm Quỳnh Anh",
      avatarUrl: null,
      contactEmail: "anh@gmail.com",
      jobId: "job-closed",
      jobTitle: "UI/UX Product Designer",
      jobStatus: "HET_HAN",
      isJobActive: false,
      appliedAt: "2026-11-20T00:00:00.000Z",
      status: "DA_XEM",
      cvUrl: "https://res.cloudinary.com/demo/cv-anh.pdf",
      aiMatchScore: 88,
      graduationStatus: "DA_TOT_NGHIEP",
      educationLabel: "ĐH Mỹ Thuật",
      skills: ["Figma"],
      todayInterview: null,
      ownerHrId: "hr-owner",
      ownerHrName: "Trần Hoàng Owner",
      isOwnedByCurrentHr: true,
    },
  ];
}

test.describe("Employer Applications Filter & Quick Review", () => {
  test("[Đơn giản] Mặc định chỉ hiện ứng viên tin đang tuyển, bỏ dropdown sửa status trực tiếp và hiện nút Xem CV PDF + Chi tiết & Xử lý", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await mockEmployerSessionAndProfile(page, "OWNER");
    await page.route("**/applications/employer*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildAppsFixture().filter((a) => a.isOwnedByCurrentHr),
        ),
      }),
    );

    await page.goto("/applications");

    await expect(
      page.getByRole("heading", { name: "Quản lý ứng viên nộp đơn" }),
    ).toBeVisible();
    await expect(
      page.getByText("Quản trị viên công ty • OWNER").first(),
    ).toBeVisible();
    await expect(page.getByText("2 hồ sơ", { exact: true })).toBeVisible();

    await expect(page.getByText("Nguyễn Minh Tuấn")).toBeVisible();
    await expect(page.getByText("Trần Thu Hà")).toBeVisible();
    await expect(page.getByText("Phạm Quỳnh Anh")).toHaveCount(0);

    await expect(
      page.locator('select[aria-label^="Cập nhật trạng thái hồ sơ"]'),
    ).toHaveCount(0);

    const cvLink = page.getByRole("link", { name: "Xem CV PDF" }).first();
    await expect(cvLink).toHaveAttribute("target", "_blank");
    await expect(
      page.getByRole("link", { name: /Chi tiết & Xử lý/ }).first(),
    ).toHaveAttribute("href", "/applications/app-1");

    await expect(page.getByRole("button", { name: "Xuất danh sách" })).toHaveCount(
      0,
    );
    expect(pageErrors).toEqual([]);
  });

  test("[Trung bình] Lọc Chưa tốt nghiệp, lọc AI Match >= 80%, sắp xếp và bật Gồm cả tin đã đóng/hết hạn", async ({
    page,
  }) => {
    await mockEmployerSessionAndProfile(page, "OWNER");
    await page.route("**/applications/employer*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildAppsFixture().filter((a) => a.isOwnedByCurrentHr),
        ),
      }),
    );

    await page.goto("/applications");

    await page
      .getByLabel("Lọc theo học vấn")
      .selectOption("CHUA_TOT_NGHIEP");
    await expect(page.getByText("Nguyễn Minh Tuấn")).toBeVisible();
    await expect(page.getByText("Trần Thu Hà")).toHaveCount(0);

    await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
    await page.getByLabel("Lọc theo độ phù hợp AI").selectOption("HIGH");
    await page.getByLabel("Sắp xếp ứng viên").selectOption("AI_DESC");
    await expect(page.getByText("Nguyễn Minh Tuấn")).toBeVisible();
    await expect(page.getByText("Trần Thu Hà")).toBeVisible();

    await page
      .getByRole("button", { name: /Gồm cả tin đã đóng\/hết hạn/ })
      .click();
    await expect(page.getByText("Phạm Quỳnh Anh")).toBeVisible();
    await expect(page.getByText("Hết hạn", { exact: true })).toBeVisible();
  });

  test("[Phức tạp] Đi từ Dashboard (?status=CHO_DUYET) tự active Mới nộp, chuyển sang Lịch phỏng vấn hôm nay và giữ Chỉ đọc/Bàn giao tin ở Toàn công ty", async ({
    page,
  }) => {
    await mockEmployerSessionAndProfile(page, "OWNER");
    const allApps = buildAppsFixture();

    await page.route("**/applications/employer*", (route) => {
      const url = new URL(route.request().url());
      const scope = url.searchParams.get("scope");
      const list =
        scope === "company"
          ? allApps
          : allApps.filter((a) => a.isOwnedByCurrentHr);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(list),
      });
    });

    await page.goto("/applications?status=CHO_DUYET");

    await expect(page.getByRole("tab", { name: /Mới nộp/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("button", { name: /hồ sơ mới chưa xem/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Nguyễn Minh Tuấn")).toBeVisible();
    await expect(page.getByText("Trần Thu Hà")).toHaveCount(0);

    await page.getByRole("button", { name: /lịch phỏng vấn hôm nay/ }).click();
    await expect(page.getByText("Trần Thu Hà")).toBeVisible();
    await expect(page.getByText("14:00 hôm nay • Google Meet")).toBeVisible();
    await expect(page.getByText("Nguyễn Minh Tuấn")).toHaveCount(0);

    await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
    await page.getByRole("button", { name: "Toàn công ty" }).click();
    await expect(page.getByText("Lê Hoàng Nam")).toBeVisible();
    await expect(page.getByText("Phụ trách: Lê Thảo HR")).toBeVisible();
    await expect(page.getByText("Chỉ đọc", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Bàn giao tin" }),
    ).toBeVisible();

    await page.goto("/applications?quick=interviews&scope=company");
    await expect(
      page.getByRole("button", { name: /lịch phỏng vấn hôm nay/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Trần Thu Hà")).toBeVisible();
    await expect(page.getByText("Nguyễn Minh Tuấn")).toHaveCount(0);
  });
});
