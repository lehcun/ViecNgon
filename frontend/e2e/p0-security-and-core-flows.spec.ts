import { expect, test } from "@playwright/test";
import { mockAuthSession } from "./helpers/mockAuth";

test.describe("P0 Security, Honesty, KYB, Freemium Quota & Real Interviews", () => {
  test("Simple: Trang công ty 0 đánh giá hiển thị trung thực (không bịa 4.8★, 97%, giải thưởng giả)", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/company/startup-trung-thuc", (route) => {
      if (route.request().resourceType() === "document") {
        return route.continue();
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "ct-honest-1",
          name: "Startup Trung Thực",
          logo: null,
          location: "Quận 1, TP.HCM",
          citiesDisplay: "TP.HCM",
          website: "https://startup.vn",
          slug: "startup-trung-thuc",
          description: "<p>Công ty sản phẩm SaaS.</p>",
          benefits: null,
          skills: ["TypeScript"],
          aboutMe: null,
          country: "Việt Nam",
          city: "TP.HCM",
          companyModel: "Product",
          industry: "Phần mềm",
          size: "10 - 50 nhân viên",
          workingTime: null,
          otPolicy: null,
          awards: [],
          sectionImages: { introImages: [], cultureImages: [] },
          branches: [],
          totalJobs: 0,
          activeJobs: [],
          reviewSummary: {
            averageRating: 0,
            recommendPercent: 0,
            totalReviews: 0,
            latestReview: null,
          },
          reviews: [],
          totalPosts: 0,
          posts: [],
          followerCount: 0,
        }),
      });
    });

    await page.route("**/reviews/company/ct-honest-1", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          reviews: [],
          summary: { averageRating: 0, recommendPercent: 0, totalReviews: 0 },
        }),
      }),
    );

    await page.goto("/company/startup-trung-thuc");

    await expect(
      page.getByRole("heading", { name: "Startup Trung Thực", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("0.0")).toBeVisible();
    await expect(page.getByText("0 đánh giá").first()).toBeVisible();
    await expect(page.getByText("Đang cập nhật").first()).toBeVisible();

    await expect(page.getByText("4.8")).toHaveCount(0);
    await expect(
      page.getByText("Công ty IT tốt nhất Việt Nam 2026"),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Medium: Đăng ký NTD bắt buộc KYB (MST + GPKD) và Pricing yêu cầu xác nhận trước khi mua", async ({
    page,
  }) => {
    let registerPayload: Record<string, unknown> | null = null;
    await page.route("**/company/employer-landing", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          stats: { candidatesCount: 10, companiesCount: 5, activeJobsCount: 8 },
          packages: [],
          partners: [],
        }),
      }),
    );
    await page.route("**/auth/register/employer/request-otp", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          cooldownSeconds: 60,
          expiresInSeconds: 900,
          message: "Đã gửi mã OTP.",
        }),
      }),
    );
    await page.route("**/auth/register/employer/verify-otp", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ verifiedEmailToken: "verified-tok-kyb" }),
      }),
    );
    await page.route("**/auth/register/employer/upload-license", (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          url: "https://res.cloudinary.com/demo/image/upload/gpkd-test.pdf",
        }),
      }),
    );
    await page.route("**/auth/register/employer", async (route) => {
      registerPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          pendingApproval: true,
          message: "Đăng ký thành công",
          user: {
            id: "acc-new",
            email: "hr@kybtest.vn",
            name: "Trần KYB",
            role: "NHATUYENDUNG",
            status: "CHUAKICHHOAT",
            companyName: "KYB Tech JSC",
          },
        }),
      });
    });

    await page.goto("/employer");
    await page.getByLabel(/Họ và tên người đại diện/i).fill("Trần KYB");
    await page.getByLabel(/Email công ty/i).fill("hr@kybtest.vn");
    await page.getByLabel(/Số điện thoại/i).fill("0912345678");
    await page.getByLabel(/Chức vụ/i).fill("HR Manager");
    await page.locator("#password").fill("Password123!");
    await page.locator("#confirmPassword").fill("Password123!");
    await page
      .getByRole("button", { name: /Tiếp tục — Xác thực email/i })
      .click();

    for (let i = 0; i < 6; i += 1) {
      await page.locator(`#otp-digit-${i}`).fill(String(i + 1));
    }
    await page
      .getByRole("button", { name: /Xác thực & Sang Bước 2/i })
      .click();

    await page.getByLabel(/Tên công ty/i).fill("KYB Tech JSC");
    await page.getByLabel(/Thành phố \/ Trụ sở chính/i).selectOption("Hà Nội");
    await page.locator("#agreed").check();
    await page
      .getByRole("button", { name: /Hoàn tất đăng ký doanh nghiệp/i })
      .click();

    await expect(
      page.getByText("Vui lòng nhập Mã số thuế doanh nghiệp."),
    ).toBeVisible();
    await expect(
      page.getByText(/Vui lòng tải lên Giấy phép kinh doanh/i),
    ).toBeVisible();

    await page.getByLabel(/Mã số thuế/i).fill("0123456789");
    await page.locator("#businessLicense").setInputFiles({
      name: "gpkd.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%test"),
    });
    await expect(page.getByText("gpkd.pdf")).toBeVisible();

    await page
      .getByRole("button", { name: /Hoàn tất đăng ký doanh nghiệp/i })
      .click();

    await expect(
      page.getByText(/Đang chờ Quản trị viên xác thực/i).or(
        page.getByText(/KYB Tech JSC/i).first(),
      ),
    ).toBeVisible();
    expect(registerPayload).toMatchObject({
      taxCode: "0123456789",
      businessLicenseUrl:
        "https://res.cloudinary.com/demo/image/upload/gpkd-test.pdf",
    });

    // Kiểm tra Modal xác nhận tại /pricing
    await mockAuthSession(page, {
      id: "tk-owner",
      name: "Owner Test",
      email: "owner@corp.vn",
      role: "NHATUYENDUNG",
    });
    await page.route("**/recruiter/profile", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          recruiterId: "hr-1",
          accountId: "tk-owner",
          companyId: "ct-1",
          companyRole: "OWNER",
          company: { name: "Corp", slug: "corp" },
          account: { email: "owner@corp.vn", userName: "Owner Test" },
          statistics: { totalJobs: 0, totalViews: 0, totalApplications: 0 },
          recentApplicants: [],
          jobs: { count: 0, list: [] },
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
    await page.route("**/employer/notifications*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [],
          total: 0,
          allCount: 0,
          unreadCount: 0,
          readCount: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        }),
      }),
    );
    await page.route("**/campaigns/packages", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            maGoi: "pkg-basic",
            tieuDe: "Gói Cơ Bản",
            loaiQuangCao: "BASIC",
            gia: 500000,
            thoiGianHieuLuc: 14,
            soLuotDangTin: 1,
            priorityLevel: 1,
            features: ["1 lượt đăng tin"],
          },
        ]),
      }),
    );

    let purchaseCalled = false;
    await page.route("**/campaigns/purchase", async (route) => {
      purchaseCalled = true;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ message: "OK", campaignId: "m-1" }),
      });
    });

    await page.goto("/pricing");
    await page.getByRole("button", { name: /Chọn Gói Cơ Bản/i }).click();
    expect(purchaseCalled).toBe(false);
    await expect(
      page.getByRole("heading", { name: "Xác nhận kích hoạt gói dịch vụ" }),
    ).toBeVisible();
    await expect(page.getByText(/sắp tích hợp chuyển khoản VietQR/i)).toBeVisible();
  });

  test("Complex: Ứng viên thấy lịch PV thật (không Meet giả) & Dropdown NTD không còn link 404", async ({
    page,
  }) => {
    // 1. Candidate Applied Jobs real interview
    await mockAuthSession(page, {
      id: "tk-uv-1",
      name: "Nguyễn Ứng Viên",
      email: "uv@viecngon.vn",
      role: "UNGVIEN",
    });
    await page.route("**/notifications*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], unreadCount: 0 }),
      }),
    );
    await page.route("**/candidate/applied-jobs", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            applicationId: "don-real-1",
            appliedDate: "2026-12-01T00:00:00.000Z",
            applicationStatus: "PHONG_VAN",
            cvUrl: "https://cdn.example/cv.pdf",
            interviews: [
              {
                id: "iv-real-1",
                scheduledAt: "2026-12-10T07:30:00.000Z",
                mode: "ONLINE",
                location: null,
                meetingLink: "https://meet.google.com/real-abc-xyz",
                note: "Chuẩn bị demo project Next.js",
                status: "Đã lên lịch",
              },
            ],
            job: {
              id: "job-1",
              title: "Senior Frontend Engineer",
              slug: "senior-frontend-engineer",
              location: "TP.HCM",
              workModel: "Hybrid",
              salaryDisplay: "30 - 45 triệu",
              status: "DA_DUYET",
              deadline: "2026-12-31T00:00:00.000Z",
              company: { name: "RealCorp", logo: null, slug: "realcorp" },
            },
          },
        ]),
      }),
    );

    await page.goto("/my-jobs/applied");
    await page.getByRole("button", { name: /Xem tiến trình/i }).click();

    await expect(
      page.getByText("https://meet.google.com/real-abc-xyz"),
    ).toBeVisible();
    await expect(
      page.getByText("Chuẩn bị demo project Next.js"),
    ).toBeVisible();
    await expect(
      page.locator('a[href="https://meet.google.com/viecngon-interview"]'),
    ).toHaveCount(0);

    // 2. Employer Dropdown no 404 hrefs & Post Job Quota display
    await mockAuthSession(page, {
      id: "tk-emp-1",
      name: "HR Owner",
      email: "owner@realcorp.vn",
      role: "NHATUYENDUNG",
    });
    await page.route("**/recruiter/profile", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          recruiterId: "hr-1",
          accountId: "tk-emp-1",
          companyId: "ct-1",
          companyRole: "OWNER",
          account: { email: "owner@realcorp.vn", userName: "HR Owner" },
          company: { name: "RealCorp", slug: "realcorp" },
          statistics: { totalJobs: 1, totalViews: 10, totalApplications: 1 },
          recentApplicants: [],
          jobs: { count: 1, list: [] },
        }),
      }),
    );
    await page.route("**/employer/profile", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          company: { maCongTy: "ct-1", tenCongTy: "RealCorp", slug: "realcorp" },
          branches: [],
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
    await page.route("**/campaigns/quota", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          paidCreditsRemaining: 0,
          freeMonthlyLimit: 2,
          freeMonthlyUsed: 0,
          freeMonthlyRemaining: 2,
          totalAvailableCredits: 2,
        }),
      }),
    );
    await page.route("**/skill", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ id: "sk-1", name: "TypeScript" }]),
      }),
    );
    await page.route("**/employer/notifications*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [],
          total: 0,
          allCount: 0,
          unreadCount: 0,
          readCount: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        }),
      }),
    );

    await page.goto("/post-job");
    await expect(
      page.getByText(/Miễn phí tháng: 2\/2 · Gói trả phí: 0/i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Lưu nháp \(0 lượt\)/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /HR Owner/i }).click();
    await expect(
      page.locator('a[href="/company/realcorp"]'),
    ).toBeVisible();
    await expect(
      page.locator('a[href^="/employer-dashboard/"]'),
    ).toHaveCount(0);
    await expect(page.locator('a[href="/companies/profile"]')).toHaveCount(0);
  });
});
