import { test, expect, type Page } from "@playwright/test";
import type { NotificationItemResponse } from "@viecngon/types";
import { mockAuthSession } from "./helpers/mockAuth";

async function mockEmployerShell(page: Page) {
  await mockAuthSession(page, {
    id: "tk-owner-1",
    name: "Trần Hoàng Owner",
    email: "owner@viecngon.vn",
    role: "NHATUYENDUNG",
  });

  await page.route("**/recruiter/profile", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        recruiterId: "hr-owner",
        accountId: "tk-owner-1",
        companyId: "ct-1",
        companyRole: "OWNER",
        account: {
          email: "owner@viecngon.vn",
          userName: "Trần Hoàng Owner",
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
        statistics: { totalJobs: 2, totalViews: 10, totalApplications: 5 },
        recentApplicants: [],
        jobs: { count: 2, list: [] },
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

  await page.route("**/recruiter/dashboard/overview*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        role: "OWNER",
        effectiveScope: "company",
        canSwitchScope: true,
        companyName: "FPT Software",
        recruiterName: "Trần Hoàng Owner",
        range: "7d",
        kpis: {
          totalJobs: { count: 2, changeThisMonth: 1 },
          activeJobs: { count: 2 },
          pendingJobs: { count: 0, avgReviewTimeText: "~2h xét duyệt" },
          totalApplications: { count: 5, percentChangeThisWeek: 10 },
        },
        trend: [],
        funnel: { newApplications: 2, reviewed: 1, interview: 1, hired: 1 },
        actionQueue: {
          unreviewedApplicationsCount: 2,
          highMatchUnreviewedCount: 1,
          todayInterviewsCount: 1,
          todayInterviewTimes: ["14:00"],
          hasOnlineInterviewToday: true,
          expiringJobsCount: 0,
          nearestExpiringJob: null,
        },
        recentJobs: [],
        recentApplicants: [],
      }),
    }),
  );
}

function createNotificationsSeed(): NotificationItemResponse[] {
  const now = Date.now();
  return [
    {
      id: "n-1",
      title: "Ứng viên mới: Nguyễn Minh Tuấn ứng tuyển Senior Backend Engineer",
      content: "AI Match đánh giá độ phù hợp 92% • 4 năm kinh nghiệm NestJS.",
      status: "CHUA_DOC",
      actionUrl: "/applications/app-1",
      createdAt: new Date(now - 10 * 60 * 1000).toISOString(),
    },
    {
      id: "n-2",
      title: "Nhắc lịch phỏng vấn lúc 14:00 hôm nay",
      content: "Ứng viên Trần Thu Hà — Google Meet https://meet.google.com/abc-xyz",
      status: "CHUA_DOC",
      actionUrl: "/applications?quick=interviews",
      createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
    },
    {
      id: "n-3",
      title: 'Tin tuyển dụng "QA Automation Engineer" đã được phê duyệt',
      content: "Tin đã hiển thị công khai trên ViecNgon.",
      status: "CHUA_DOC",
      actionUrl: "/employer-jobs",
      createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "n-4",
      title: 'Quản trị viên đã bàn giao tin "Product Designer" cho bạn',
      content: "Bạn hiện phụ trách toàn bộ 18 hồ sơ của tin này.",
      status: "CHUA_DOC",
      actionUrl: "/employer-permissions",
      createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "n-5",
      title: 'Chiến dịch đẩy tin VIP "Senior Backend" sắp hết hạn',
      content: "Còn 2 ngày hiệu lực • Đã mang lại 32 hồ sơ.",
      status: "DA_DOC",
      actionUrl: "/campaigns",
      createdAt: new Date(now - 28 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "n-6",
      title: 'Tin "DevOps Engineer" cần chỉnh sửa trước khi duyệt',
      content: "Lý do: Bổ sung khoảng lương dự kiến.",
      status: "DA_DOC",
      actionUrl: "/employer-jobs",
      createdAt: new Date(now - 30 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

async function mockNotificationApis(
  page: Page,
  seed: NotificationItemResponse[],
  fakeTotalOverride?: number,
) {
  let items = [...seed];

  await page.route("**/notifications**", (route) => {
    const reqUrl = route.request().url();
    const method = route.request().method();
    const url = new URL(reqUrl);
    const path = url.pathname;

    if (path.endsWith("/notifications/unread-count")) {
      const unread = items.filter((i) => i.status === "CHUA_DOC").length;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ count: unread }),
      });
    }

    if (path.endsWith("/notifications/read-all") && method === "PATCH") {
      items = items.map((i) => ({ ...i, status: "DA_DOC" as const }));
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "OK", updatedCount: items.length }),
      });
    }

    if (/\/notifications\/[^/]+\/read$/.test(path) && method === "PATCH") {
      const parts = path.split("/");
      const id = parts[parts.length - 2];
      items = items.map((i) =>
        i.id === id ? { ...i, status: "DA_DOC" as const } : i,
      );
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id, status: "DA_DOC" }),
      });
    }

    if (/\/notifications\/[^/]+$/.test(path) && method === "DELETE") {
      const id = path.split("/").pop();
      items = items.filter((i) => i.id !== id);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Deleted", deletedCount: 1 }),
      });
    }

    const filter = url.searchParams.get("filter") || "ALL";
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const limit = Number(url.searchParams.get("limit") || 20);

    let filtered = items;
    if (filter === "UNREAD") {
      filtered = filtered.filter((i) => i.status === "CHUA_DOC");
    } else if (filter === "READ") {
      filtered = filtered.filter((i) => i.status === "DA_DOC");
    }
    if (q) {
      filtered = filtered.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.content.toLowerCase().includes(q),
      );
    }

    const unreadCount = items.filter((i) => i.status === "CHUA_DOC").length;
    const readCount = items.filter((i) => i.status === "DA_DOC").length;
    const sliced = filtered.slice(0, limit);
    const total =
      fakeTotalOverride && filter === "ALL" && !q
        ? Math.max(fakeTotalOverride, filtered.length)
        : filtered.length;

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: sliced,
        total,
        allCount: items.length,
        unreadCount,
        readCount,
        page: 1,
        limit,
        totalPages: 1,
      }),
    });
  });
}

test.describe("Employer Notifications Center & Bell Dropdown", () => {
  test("[Đơn giản] Dropdown chuông giới hạn 5 tin mới nhất và nút Xem tất cả nhảy vào /employer-notifications", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await mockEmployerShell(page);
    await mockNotificationApis(page, createNotificationsSeed());

    await page.goto("/employer-dashboard");

    await page
      .getByRole("button", { name: "Thông báo nhà tuyển dụng" })
      .click();

    await expect(page.getByText("Thông báo (4 mới)")).toBeVisible();
    await expect(
      page.getByText("Ứng viên mới: Nguyễn Minh Tuấn ứng tuyển Senior Backend Engineer"),
    ).toBeVisible();
    await expect(
      page.getByText('Tin "DevOps Engineer" cần chỉnh sửa trước khi duyệt'),
    ).toHaveCount(0);

    await page.getByRole("link", { name: "Xem tất cả thông báo" }).click();
    await expect(page).toHaveURL(/\/employer-notifications/);

    await expect(
      page.getByRole("heading", { name: "Thông báo", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("4 chưa đọc", { exact: true })).toBeVisible();
    await expect(page.getByText("HÔM NAY", { exact: true })).toBeVisible();
    await expect(page.getByText("Tóm tắt chưa đọc")).toBeVisible();
    await expect(page.getByText("Tùy chọn nhận thông báo")).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[Trung bình] Lọc danh mục Ứng viên, tìm kiếm, bấm Tóm tắt chưa đọc và đổi Tùy chọn nhận thông báo", async ({
    page,
  }) => {
    await mockEmployerShell(page);
    await mockNotificationApis(page, createNotificationsSeed());

    await page.goto("/employer-notifications");

    await page.getByRole("button", { name: "Ứng viên", exact: true }).click();
    await expect(
      page.getByText("Ứng viên mới: Nguyễn Minh Tuấn ứng tuyển Senior Backend Engineer"),
    ).toBeVisible();
    await expect(
      page.getByText('Tin tuyển dụng "QA Automation Engineer" đã được phê duyệt'),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Tất cả", exact: true }).click();
    await page.getByPlaceholder("Tìm trong thông báo...").fill("DevOps");
    await expect(
      page.getByText('Tin "DevOps Engineer" cần chỉnh sửa trước khi duyệt'),
    ).toBeVisible();

    await page.getByPlaceholder("Tìm trong thông báo...").fill("");
    await page.getByRole("button", { name: /Lịch phỏng vấn/ }).click();
    await expect(
      page.getByText("Nhắc lịch phỏng vấn lúc 14:00 hôm nay"),
    ).toBeVisible();

    const emailSwitch = page.getByRole("switch", {
      name: "Email khi có ứng viên mới",
    });
    await expect(emailSwitch).toHaveAttribute("aria-checked", "true");
    await emailSwitch.click();
    await expect(emailSwitch).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText("Đã lưu tùy chọn thông báo")).toBeVisible();
  });

  test("[Phức tạp] Đánh dấu tất cả đã đọc -> Empty State tab Chưa đọc, xóa 1 thông báo và Tải thêm thông báo", async ({
    page,
  }) => {
    await mockEmployerShell(page);
    await mockNotificationApis(page, createNotificationsSeed(), 18);

    await page.goto("/employer-notifications");

    await expect(
      page.getByRole("button", { name: "Tải thêm thông báo" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }).click();
    await expect(page.getByText("0 chưa đọc", { exact: true })).toBeVisible();

    await page.getByRole("tab", { name: /Chưa đọc/ }).click();
    await expect(page.getByText("Bạn đã đọc hết thông báo")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }),
    ).toBeDisabled();

    await page.getByRole("button", { name: "Xem tất cả thông báo" }).click();
    await expect(
      page.getByText("Ứng viên mới: Nguyễn Minh Tuấn ứng tuyển Senior Backend Engineer"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Xóa thông báo" }).first().click();
    await expect(
      page.getByText("Ứng viên mới: Nguyễn Minh Tuấn ứng tuyển Senior Backend Engineer"),
    ).toHaveCount(0);
  });
});
