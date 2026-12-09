import { expect, test } from "@playwright/test";
import type {
  AdminCompanyDetailResponse,
  AdminCompanyItem,
  AdminSkillItem,
} from "@viecngon/types";
import { setupAdminDashboardMocks } from "./helpers/mockEmployerAndAdminData";

function isFrontendDocumentOrAsset(route: import("@playwright/test").Route) {
  const url = route.request().url();
  return !url.startsWith("http://localhost:3001");
}

async function stubCommonAdminChrome(page: import("@playwright/test").Page) {
  await setupAdminDashboardMocks(page);
  await page.route("**/admin/notifications**", (route) => {
    if (isFrontendDocumentOrAsset(route)) return route.continue();
    const url = route.request().url();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(
        url.includes("unread-count")
          ? { count: 0 }
          : {
              data: [],
              total: 0,
              allCount: 0,
              unreadCount: 0,
              readCount: 0,
              page: 1,
              limit: 20,
              totalPages: 1,
            },
      ),
    });
  });
  await page.route("**/admin/reviews**", (route) => {
    if (isFrontendDocumentOrAsset(route)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [],
        pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
        counts: { pending: 0, approved: 0, rejected: 0, hidden: 0, reported: 0 },
      }),
    });
  });
}

test.describe("Admin Portal Completion (/admin/companies, /admin/skills, /admin/audit-logs)", () => {
  test("Simple: Sidebar hiển thị mục Doanh nghiệp & KYB và /admin/companies render danh sách KPI", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await stubCommonAdminChrome(page);
    const items: AdminCompanyItem[] = [
      {
        maCongTy: "cty-kyb-1",
        tenCongTy: "FPT Software",
        tenPhapLy: "Công ty TNHH Phần mềm FPT",
        slug: "fpt-software",
        logoUrl: null,
        maSoThue: "0101248141",
        giayPhepKdUrl: "https://cdn.example.com/gpkd-fpt.pdf",
        trangThaiXacThuc: "CHO_XAC_THUC",
        lyDoTuChoiKyb: null,
        lyDoDinhChi: null,
        ngayXacThuc: null,
        ngayDinhChi: null,
        ngayTao: "2026-12-01T08:00:00.000Z",
        ownerEmail: "hr@fpt.com",
        ownerName: "Nguyễn HR",
        hrCount: 2,
        activeJobsCount: 5,
        postsCount: 1,
      },
    ];

    await page.route("**/admin/companies**", (route) => {
      if (isFrontendDocumentOrAsset(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items,
          pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          summary: {
            all: 1,
            pending: 1,
            verified: 0,
            rejected: 0,
            suspended: 0,
          },
        }),
      });
    });

    await page.goto("/admin/companies");

    await expect(
      page.getByRole("link", { name: /Doanh nghiệp & KYB/i }),
    ).toHaveAttribute("href", "/admin/companies");
    await expect(page.getByText("FPT Software")).toBeVisible();
    await expect(page.getByText("0101248141")).toBeVisible();
    await expect(page.getByText("Đã nộp GPKD")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Medium: Duyệt KYB, Kiểm duyệt bài viết & Đình chỉ doanh nghiệp tại /admin/companies", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await stubCommonAdminChrome(page);

    const detail: AdminCompanyDetailResponse = {
      maCongTy: "cty-2",
      tenCongTy: "Alpha Cloud JSC",
      tenPhapLy: "Công ty Cổ phần Alpha Cloud",
      slug: "alpha-cloud",
      logoUrl: null,
      maSoThue: "0312345678",
      giayPhepKdUrl: "https://cdn.example.com/gpkd-alpha.pdf",
      trangThaiXacThuc: "CHO_XAC_THUC",
      lyDoTuChoiKyb: null,
      lyDoDinhChi: null,
      ngayXacThuc: null,
      ngayDinhChi: null,
      ngayTao: "2026-12-01T08:00:00.000Z",
      ownerEmail: "owner@alphacloud.vn",
      ownerName: "Trần Owner",
      hrCount: 1,
      activeJobsCount: 3,
      postsCount: 1,
      website: "https://alphacloud.vn",
      thanhPho: "TP.HCM",
      diaChi: "Quận 1",
      moHinhCongTy: "Product",
      quyMo: "50-100 nhân sự",
      baiViets: [
        {
          maBaiViet: "post-1",
          tieuDe: "Văn hóa Engineering tại Alpha Cloud",
          anhBiaUrl: null,
          noiDung: "<p>Chia sẻ kinh nghiệm Kubernetes và Go.</p>",
          ngayDang: "2026-12-03T08:00:00.000Z",
          trangThai: "HIEN_THI",
          lyDoAn: null,
        },
      ],
    };

    let approvedCalled = false;
    let hiddenPostReason = "";
    let suspendedReason = "";

    await page.route("**/admin/companies**", (route) => {
      if (isFrontendDocumentOrAsset(route)) return route.continue();
      const req = route.request();
      const url = req.url();

      if (url.endsWith("/kyb") && req.method() === "PATCH") {
        approvedCalled = true;
        detail.trangThaiXacThuc = "DA_XAC_THUC";
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message: 'Đã xác thực KYB và cấp tick xanh cho "Alpha Cloud JSC".',
            company: detail,
          }),
        });
      }

      if (url.includes("/posts/post-1/moderate") && req.method() === "PATCH") {
        const body = req.postDataJSON() as { action: string; reason?: string };
        hiddenPostReason = body.reason || "";
        detail.baiViets[0].trangThai = "DA_AN";
        detail.baiViets[0].lyDoAn = hiddenPostReason;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message: "Đã ẩn bài viết.",
            post: detail.baiViets[0],
          }),
        });
      }

      if (url.endsWith("/suspend") && req.method() === "PATCH") {
        const body = req.postDataJSON() as { reason: string };
        suspendedReason = body.reason;
        detail.trangThaiXacThuc = "BI_DINH_CHI";
        detail.lyDoDinhChi = suspendedReason;
        detail.activeJobsCount = 0;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message: 'Đã đình chỉ "Alpha Cloud JSC".',
            company: detail,
          }),
        });
      }

      if (url.includes("/admin/companies/cty-2")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(detail),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [detail],
          pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          summary: {
            all: 1,
            pending: detail.trangThaiXacThuc === "CHO_XAC_THUC" ? 1 : 0,
            verified: detail.trangThaiXacThuc === "DA_XAC_THUC" ? 1 : 0,
            rejected: 0,
            suspended: detail.trangThaiXacThuc === "BI_DINH_CHI" ? 1 : 0,
          },
        }),
      });
    });

    await page.goto("/admin/companies");

    // 1. Duyệt KYB
    await page.getByRole("button", { name: "Duyệt KYB Alpha Cloud JSC" }).click();
    await expect.poll(() => approvedCalled).toBe(true);

    // 2. Mở Drawer chi tiết -> Tab Bài viết -> Ẩn bài viết
    await page.getByRole("button", { name: "Chi tiết Alpha Cloud JSC" }).click();
    await page.getByRole("button", { name: /Kiểm duyệt bài viết/i }).click();
    await page.getByRole("button", { name: "Ẩn bài viết" }).click();
    await page.locator("#company-action-reason").fill("Nội dung chứa spam");
    await page.getByRole("button", { name: "Xác nhận" }).click();
    await expect.poll(() => hiddenPostReason).toBe("Nội dung chứa spam");

    // 3. Chuyển sang tab Hồ sơ KYB -> Đình chỉ doanh nghiệp
    await page.getByRole("button", { name: /Hồ sơ KYB/i }).click();
    await page.getByRole("button", { name: "Đình chỉ doanh nghiệp" }).click();
    await page
      .locator("#company-action-reason")
      .fill("Thu phí ứng viên trái phép");
    await page.getByRole("button", { name: "Xác nhận" }).click();
    await expect
      .poll(() => suspendedReason)
      .toBe("Thu phí ứng viên trái phép");

    expect(errors).toEqual([]);
  });

  test("Complex: Duyệt/Alias kỹ năng AI tại /admin/skills & cảnh báo Export + dọn Audit Log tại /admin/audit-logs", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await stubCommonAdminChrome(page);

    const skills: AdminSkillItem[] = [
      {
        maKyNang: "sk-next-ai",
        tenKyNang: "Next.js 15",
        trangThai: "CHO_DUYET",
        nguonTao: "AI_PARSER",
        aliases: [],
        jobsCount: 0,
        candidatesCount: 2,
        totalUsage: 2,
      },
      {
        maKyNang: "sk-react",
        tenKyNang: "ReactJS",
        trangThai: "DA_DUYET",
        nguonTao: "ADMIN",
        aliases: [
          {
            maAlias: "al-1",
            tenAlias: "React.js",
            ngayTao: "2026-12-01T00:00:00.000Z",
          },
        ],
        jobsCount: 10,
        candidatesCount: 15,
        totalUsage: 25,
      },
    ];

    let approvedId = "";
    let addedAlias = "";

    await page.route("**/admin/skills**", (route) => {
      if (isFrontendDocumentOrAsset(route)) return route.continue();
      const req = route.request();
      const url = new URL(req.url());
      const pathname = url.pathname;

      if (req.method() === "PATCH" && pathname.endsWith("/approve")) {
        approvedId = pathname.split("/")[3];
        const item = skills.find((s) => s.maKyNang === approvedId);
        if (item) item.trangThai = "DA_DUYET";
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message: `Đã duyệt kỹ năng "${item?.tenKyNang}" thành chuẩn hệ thống.`,
            skill: item,
          }),
        });
      }

      if (req.method() === "POST" && pathname.endsWith("/aliases")) {
        const body = req.postDataJSON() as { tenAlias: string };
        addedAlias = body.tenAlias;
        skills[1].aliases.push({
          maAlias: "al-2",
          tenAlias: addedAlias,
          ngayTao: new Date().toISOString(),
        });
        return route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            message: `Đã thêm từ đồng nghĩa "${addedAlias}".`,
            skill: skills[1],
          }),
        });
      }

      const status = url.searchParams.get("status") || "ALL";
      const filtered = skills.filter((s) =>
        status === "ALL" ? true : s.trangThai === status,
      );

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: filtered,
          pagination: { page: 1, limit: 15, total: filtered.length, totalPages: 1 },
          summary: {
            total: skills.length,
            inUse: skills.filter((s) => s.totalUsage > 0).length,
            unused: skills.filter((s) => s.totalUsage === 0).length,
            pending: skills.filter((s) => s.trangThai === "CHO_DUYET").length,
          },
        }),
      });
    });

    await page.goto("/admin/skills");
    await page.getByRole("button", { name: /Chờ duyệt \(AI\)/i }).click();
    await expect(page.getByText("Next.js 15")).toBeVisible();

    await page.getByRole("button", { name: "Duyệt chuẩn Next.js 15" }).click();
    await expect.poll(() => approvedId).toBe("sk-next-ai");

    await page.getByRole("button", { name: "Tất cả", exact: true }).click();
    await page.getByRole("button", { name: "Đổi tên ReactJS" }).click();
    await page.getByLabel("Tên từ đồng nghĩa mới").fill("React 19");
    await page.getByRole("button", { name: "Thêm Alias" }).click();
    await expect.poll(() => addedAlias).toBe("React 19");
    await page.getByRole("button", { name: "Đóng hộp thoại" }).click();

    // Audit Logs: export truncation warning + cleanup
    let cleanupDays = 0;
    await page.route("**/admin/audit-logs**", (route) => {
      if (isFrontendDocumentOrAsset(route)) return route.continue();
      const req = route.request();
      const url = new URL(req.url());

      if (url.pathname.endsWith("/export")) {
        return route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="viecngon-audit.csv"',
            "X-Export-Truncated": "true",
            "X-Export-Total-Count": "12500",
            "X-Export-Max-Rows": "10000",
            "Access-Control-Expose-Headers":
              "Content-Disposition, X-Export-Truncated, X-Export-Total-Count, X-Export-Max-Rows",
          },
          body: "\uFEFFcol\r\nval",
        });
      }

      if (url.pathname.endsWith("/cleanup") && req.method() === "POST") {
        const body = req.postDataJSON() as { retentionDays: number };
        cleanupDays = body.retentionDays;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            deletedCount: 25,
            retentionDays: cleanupDays,
            cutoffDate: new Date().toISOString(),
            message: `Đã dọn 25 bản ghi nhật ký cũ hơn ${cleanupDays} ngày.`,
          }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [],
          total: 12500,
          page: 1,
          limit: 20,
          totalPages: 625,
          summary: {
            total: 12500,
            securityAlerts: 4,
            adminActions: 200,
            failedActions: 3,
          },
        }),
      });
    });

    await page.goto("/admin/audit-logs");
    await page.getByRole("button", { name: "Xuất CSV" }).click();
    await expect(page.getByText(/vượt giới hạn xuất/i)).toBeVisible();

    await page.getByRole("button", { name: "Dọn nhật ký cũ" }).click();
    await page.getByLabel("Giữ lại dữ liệu trong vòng").selectOption("90");
    await page.getByRole("button", { name: "Xác nhận dọn dẹp" }).click();
    await expect.poll(() => cleanupDays).toBe(90);

    expect(errors).toEqual([]);
  });
});
