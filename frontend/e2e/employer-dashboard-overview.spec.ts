import { test, expect, type Page } from "@playwright/test";
import type {
  EmployerCompanyRole,
  EmployerDashboardOverviewResponse,
} from "@viecngon/types";
import { mockAuthSession } from "./helpers/mockAuth";

async function mockCommonEmployerApis(
  page: Page,
  companyRole: EmployerCompanyRole,
  hrName: string,
) {
  await mockAuthSession(page, {
    id: companyRole === "OWNER" ? "tk-owner-1" : "tk-recruiter-1",
    name: hrName,
    email:
      companyRole === "OWNER" ? "owner@viecngon.vn" : "recruiter@viecngon.vn",
    role: "NHATUYENDUNG",
  });

  await page.route("**/recruiter/profile", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recruiterId: companyRole === "OWNER" ? "hr-owner" : "hr-recruiter-1",
        accountId: companyRole === "OWNER" ? "tk-owner-1" : "tk-recruiter-1",
        companyId: "ct-1",
        companyRole,
        account: {
          email:
            companyRole === "OWNER"
              ? "owner@viecngon.vn"
              : "recruiter@viecngon.vn",
          userName: hrName,
          phoneNumber: "0901234567",
        },
        company: {
          name: "FPT Software",
          legalName: "Công ty TNHH Phần mềm FPT",
          slug: "fpt-software",
          description: "Công ty công nghệ hàng đầu",
          logo: null,
          website: "https://fptsoftware.com",
          address: "Cầu Giấy, Hà Nội",
          city: "Hà Nội",
          industry: "Phần mềm",
          size: "1000+",
        },
        statistics: {
          totalJobs: 24,
          totalViews: 1200,
          totalApplications: 148,
        },
        recentApplicants: [],
        jobs: { count: 24, list: [] },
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

function buildOverviewResponse(
  overrides: Partial<EmployerDashboardOverviewResponse> = {},
): EmployerDashboardOverviewResponse {
  return {
    role: "OWNER",
    effectiveScope: "company",
    canSwitchScope: true,
    companyName: "FPT Software",
    recruiterName: "Trần Hoàng Owner",
    range: "7d",
    kpis: {
      totalJobs: { count: 24, changeThisMonth: 4 },
      activeJobs: { count: 12 },
      pendingJobs: { count: 3, avgReviewTimeText: "~2h xét duyệt" },
      totalApplications: { count: 148, percentChangeThisWeek: 18 },
    },
    trend: [
      { date: "2026-11-28", label: "T7", applications: 12 },
      { date: "2026-11-29", label: "CN", applications: 18 },
      { date: "2026-11-30", label: "T2", applications: 20 },
      { date: "2026-12-01", label: "T3", applications: 28 },
      { date: "2026-12-02", label: "T4", applications: 24 },
      { date: "2026-12-03", label: "T5", applications: 30 },
      { date: "2026-12-04", label: "T6", applications: 36 },
    ],
    funnel: {
      newApplications: 64,
      reviewed: 42,
      interview: 18,
      hired: 5,
    },
    actionQueue: {
      unreviewedApplicationsCount: 6,
      highMatchUnreviewedCount: 3,
      todayInterviewsCount: 2,
      todayInterviewTimes: ["14:00", "16:30"],
      hasOnlineInterviewToday: true,
      expiringJobsCount: 1,
      nearestExpiringJob: {
        id: "job-exp-1",
        title: "Senior Backend",
        daysLeft: 2,
      },
    },
    recentJobs: [
      {
        id: "job-1",
        title: "Senior Backend Engineer (NestJS)",
        slug: "senior-backend-nestjs",
        status: "DANG_TUYEN",
        applicationsCount: 32,
        highMatchCount: 8,
        isVip: true,
        adLabel: "HOT",
        postedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "job-2",
        title: "QA Automation Engineer",
        slug: "qa-automation",
        status: "CHO_DUYET",
        applicationsCount: 9,
        highMatchCount: 2,
        isVip: false,
        adLabel: null,
        postedAt: "2026-12-02T00:00:00.000Z",
      },
    ],
    recentApplicants: [
      {
        applicationId: "app-1",
        candidateId: "uv-1",
        candidateName: "Nguyễn Minh Tuấn",
        avatarUrl: null,
        jobTitle: "Senior Backend Engineer (NestJS)",
        aiMatchScore: 92,
        appliedAt: "2026-12-04T05:00:00.000Z",
        status: "CHO_DUYET",
      },
      {
        applicationId: "app-2",
        candidateId: "uv-2",
        candidateName: "Trần Thu Hà",
        avatarUrl: null,
        jobTitle: "QA Automation Engineer",
        aiMatchScore: null,
        appliedAt: "2026-12-04T04:00:00.000Z",
        status: "DA_XEM",
      },
    ],
    ...overrides,
  };
}

test.describe("Employer Dashboard Overview", () => {
  test("[Đơn giản] OWNER xem Dashboard tổng quan với Role Badge tương phản cao, 4 KPI, biểu đồ, phễu, việc cần xử lý và VIP/AI", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await mockCommonEmployerApis(page, "OWNER", "Trần Hoàng Owner");
    await page.route("**/recruiter/dashboard/overview*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildOverviewResponse()),
      }),
    );

    await page.goto("/employer-dashboard");

    await expect(
      page.getByRole("heading", { name: "Xin chào, FPT Software" }),
    ).toBeVisible();
    await expect(
      page.getByText("Quản trị viên công ty • OWNER").first(),
    ).toBeVisible();
    await expect(
      page.getByText("OWNER • Quản trị").first(),
    ).toBeVisible();

    await expect(page.getByText("Phạm vi toàn công ty")).toBeVisible();
    await expect(page.getByText("24", { exact: true })).toBeVisible();
    await expect(page.getByText("148", { exact: true })).toBeVisible();

    await expect(page.getByText("Hiệu suất tuyển dụng")).toBeVisible();
    await expect(page.getByText("64", { exact: true })).toBeVisible();
    await expect(page.getByText("5", { exact: true })).toBeVisible();

    await expect(page.getByText("6 hồ sơ mới chưa xem")).toBeVisible();
    await expect(page.getByText("2 lịch phỏng vấn hôm nay")).toBeVisible();
    await expect(page.getByText("1 tin tuyển dụng sắp hết hạn")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /6 hồ sơ mới chưa xem/ }),
    ).toHaveAttribute(
      "href",
      "/applications?status=CHO_DUYET&quick=unreviewed&scope=company",
    );
    await expect(
      page.getByRole("link", { name: /2 lịch phỏng vấn hôm nay/ }),
    ).toHaveAttribute("href", "/applications?quick=interviews&scope=company");

    await expect(
      page.getByText("Senior Backend Engineer (NestJS)").first(),
    ).toBeVisible();
    await expect(page.getByText("VIP", { exact: true })).toBeVisible();
    await expect(page.getByText("8 phù hợp cao")).toBeVisible();
    await expect(page.getByText("AI 92%")).toBeVisible();
    await expect(page.getByText("AI null%")).toHaveCount(0);

    expect(pageErrors).toEqual([]);
  });

  test("[Trung bình] OWNER chuyển khoảng thời gian 30 ngày và chuyển phạm vi Toàn công ty sang Của tôi", async ({
    page,
  }) => {
    await mockCommonEmployerApis(page, "OWNER", "Trần Hoàng Owner");
    const requestedUrls: string[] = [];

    await page.route("**/recruiter/dashboard/overview*", (route) => {
      const url = new URL(route.request().url());
      requestedUrls.push(url.search);
      const range = url.searchParams.get("range") === "30d" ? "30d" : "7d";
      const scope = url.searchParams.get("scope") === "mine" ? "mine" : "company";

      const data = buildOverviewResponse({
        range,
        effectiveScope: scope,
        kpis: {
          totalJobs: {
            count: scope === "mine" ? 6 : 24,
            changeThisMonth: scope === "mine" ? 1 : 4,
          },
          activeJobs: { count: scope === "mine" ? 4 : 12 },
          pendingJobs: { count: scope === "mine" ? 1 : 3, avgReviewTimeText: "~2h xét duyệt" },
          totalApplications: {
            count: scope === "mine" ? 31 : 148,
            percentChangeThisWeek: 18,
          },
        },
      });

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    });

    await page.goto("/employer-dashboard");
    await expect(page.getByText("Phạm vi toàn công ty")).toBeVisible();

    await page.getByRole("button", { name: "30 ngày" }).click();
    await expect(page.getByRole("button", { name: "30 ngày" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByRole("button", { name: "Của tôi" }).click();
    await expect(page.getByText("Phạm vi của bạn (Trần Hoàng Owner)")).toBeVisible();
    await expect(page.getByText("31", { exact: true })).toBeVisible();

    expect(requestedUrls.some((q) => q.includes("range=30d"))).toBe(true);
    expect(requestedUrls.some((q) => q.includes("scope=mine"))).toBe(true);
  });

  test("[Phức tạp] RECRUITER chỉ thấy vai trò HR tuyển dụng (không có nút chuyển scope), hiển thị trạng thái Không có việc tồn và khôi phục khi API lỗi", async ({
    page,
  }) => {
    await mockCommonEmployerApis(page, "RECRUITER", "Lê Thảo HR");

    let allowSuccess = false;
    await page.route("**/recruiter/dashboard/overview*", (route) => {
      if (!allowSuccess) {
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "Lỗi máy chủ tạm thời" }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildOverviewResponse({
            role: "RECRUITER",
            effectiveScope: "mine",
            canSwitchScope: false,
            recruiterName: "Lê Thảo HR",
            actionQueue: {
              unreviewedApplicationsCount: 0,
              highMatchUnreviewedCount: 0,
              todayInterviewsCount: 0,
              todayInterviewTimes: [],
              hasOnlineInterviewToday: false,
              expiringJobsCount: 0,
              nearestExpiringJob: null,
            },
            recentJobs: [],
            recentApplicants: [],
          }),
        ),
      });
    });

    await page.goto("/employer-dashboard");

    await expect(
      page.getByText("Không thể tải dữ liệu bảng điều khiển tuyển dụng. Vui lòng thử lại."),
    ).toBeVisible();

    allowSuccess = true;
    await page.getByRole("button", { name: "Thử lại" }).click();

    await expect(page.getByText("HR tuyển dụng • FPT Software")).toBeVisible();
    await expect(page.getByText("Phạm vi của bạn (Lê Thảo HR)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Toàn công ty" })).toHaveCount(0);

    await expect(page.getByText("Không có việc tồn")).toHaveCount(3);
    await expect(page.getByText("Chưa có tin tuyển dụng nào")).toBeVisible();
    await expect(page.getByText("Chưa có ứng viên mới")).toBeVisible();
  });
});
