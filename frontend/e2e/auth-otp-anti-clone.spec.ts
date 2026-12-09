import { expect, test } from "@playwright/test";
import { createMockJwt, mockAuthSession } from "./helpers/mockAuth";
import { setupAdminDashboardMocks } from "./helpers/mockEmployerAndAdminData";

test.describe("Anti-Clone Email & Pre-Registration OTP Flow", () => {
  test("Simple: Chặn email rác / domain lỗi ngay tại form đăng ký Ứng viên và không chuyển sang OTP", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/auth/register/candidate", (route) =>
      route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          statusCode: 400,
          message:
            "Không hỗ trợ đăng ký bằng địa chỉ email tạm thời. Vui lòng sử dụng email cá nhân hoặc công ty hợp lệ.",
          fieldErrors: {
            email:
              "Không hỗ trợ đăng ký bằng địa chỉ email tạm thời. Vui lòng sử dụng email cá nhân hoặc công ty hợp lệ.",
          },
        }),
      }),
    );

    await page.goto("/register");
    await page.locator("#name").fill("Nguyễn Văn Test");
    await page.locator("#email").fill("clone123@yopmail.com");
    await page.locator("#password").fill("Strong@123");
    await page.locator("#emailTerms").check();
    await page.getByRole("button", { name: /Đăng ký bằng email/i }).click();

    await expect(page.locator("#email-error")).toContainText(
      "Không hỗ trợ đăng ký bằng địa chỉ email tạm thời",
    );
    await expect(page.locator("#otp-digit-0")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Medium: Ứng viên đăng ký -> sai OTP báo lỗi -> gửi lại OTP -> nhập đúng OTP tự động đăng nhập", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    let currentSessionUser: Record<string, unknown> | null = null;
    await page.route("**/auth/me", (route) => {
      if (!currentSessionUser) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Chưa đăng nhập" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(currentSessionUser),
      });
    });

    await page.route("**/auth/register/candidate", (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          requiresEmailVerification: true,
          otpMode: true,
          email: "a.b+1@gmail.com",
          cooldownSeconds: 60,
          expiresInSeconds: 900,
          message: "Mã xác thực OTP 6 chữ số đã được gửi tới email của bạn.",
        }),
      }),
    );

    let verifyCalls = 0;
    await page.route("**/auth/register/candidate/verify-otp", async (route) => {
      verifyCalls += 1;
      const body = route.request().postDataJSON() as {
        email: string;
        otp: string;
      };
      if (body.otp !== "654321") {
        return route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            statusCode: 400,
            message: "Mã OTP không chính xác. Bạn còn 4 lần thử.",
          }),
        });
      }

      currentSessionUser = {
        id: "tk-uv-otp-1",
        sub: "tk-uv-otp-1",
        email: "a.b+1@gmail.com",
        name: "Nguyễn Văn OTP",
        role: "UNGVIEN",
        status: "HOATDONG",
      };
      await page.context().addCookies([
        {
          name: "access_token",
          value: createMockJwt("UNGVIEN", "HOATDONG"),
          domain: "localhost",
          path: "/",
        },
      ]);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Xác thực email và đăng ký tài khoản thành công!",
          user: currentSessionUser,
        }),
      });
    });

    let resendBody: Record<string, unknown> | null = null;
    await page.route("**/auth/register/resend-otp", (route) => {
      resendBody = route.request().postDataJSON() as Record<string, unknown>;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Đã gửi lại mã OTP mới!",
          cooldownSeconds: 60,
          expiresInSeconds: 900,
        }),
      });
    });

    await page.goto("/register");
    await page.locator("#name").fill("Nguyễn Văn OTP");
    await page.locator("#email").fill("a.b+1@gmail.com");
    await page.locator("#password").fill("Strong@123");
    await page.locator("#emailTerms").check();
    await page.getByRole("button", { name: /Đăng ký bằng email/i }).click();

    await expect(
      page.getByRole("heading", { name: "Nhập mã xác thực OTP" }),
    ).toBeVisible();
    await expect(page.getByText("a.b+1@gmail.com")).toBeVisible();

    // Nhập sai OTP -> báo lỗi
    const wrongOtp = "111111";
    for (let i = 0; i < 6; i += 1) {
      await page.locator(`#otp-digit-${i}`).fill(wrongOtp[i]);
    }
    await page.getByRole("button", { name: "Xác thực & Hoàn tất" }).click();
    await expect(
      page.getByText("Mã OTP không chính xác. Bạn còn 4 lần thử."),
    ).toBeVisible();

    // Xác nhận nút gửi lại đang đếm ngược cooldown
    await expect(
      page.getByRole("button", { name: /Gửi lại mã \(\d+s\)/ }),
    ).toBeDisabled();

    // Nhập đúng OTP -> tự đăng nhập & chuyển về dashboard
    const validOtp = "654321";
    for (let i = 0; i < 6; i += 1) {
      await page.locator(`#otp-digit-${i}`).fill(validOtp[i]);
    }
    await page.getByRole("button", { name: "Xác thực & Hoàn tất" }).click();

    await expect.poll(() => verifyCalls).toBe(2);
    expect(resendBody).toBeNull();
    await expect(page).toHaveURL(/\/dashboard/);
    expect(errors).toEqual([]);
  });

  test("Complex: NTD xác thực OTP trước Bước 2 (upload GPKD gửi x-verified-email-token) & Admin thấy badge Email cá nhân", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/companies/employer-landing", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ stats: {}, packages: [], partners: [] }),
      }),
    );

    await page.route("**/auth/register/employer/request-otp", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Mã xác thực OTP 6 chữ số đã được gửi tới email của bạn.",
          email: "founder.sme@gmail.com",
          cooldownSeconds: 60,
          expiresInSeconds: 900,
        }),
      }),
    );

    await page.route("**/auth/register/employer/verify-otp", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Xác thực email thành công!",
          email: "founder.sme@gmail.com",
          verifiedEmailToken: "emp-verified-jwt-123",
          expiresInSeconds: 1800,
        }),
      }),
    );

    let capturedUploadToken: string | undefined;
    await page.route("**/auth/register/employer/upload-license", (route) => {
      capturedUploadToken = route.request().headers()["x-verified-email-token"];
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          url: "https://res.cloudinary.com/demo/image/upload/gpkd-test.pdf",
        }),
      });
    });

    let capturedRegisterPayload: Record<string, unknown> | null = null;
    await page.route("**/auth/register/employer", (route) => {
      capturedRegisterPayload = route
        .request()
        .postDataJSON() as Record<string, unknown>;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Đăng ký doanh nghiệp thành công!",
          pendingApproval: true,
          user: {
            id: "tk-emp-1",
            email: "founder.sme@gmail.com",
            name: "Trần SME",
            role: "NHATUYENDUNG",
            status: "CHUAKICHHOAT",
            companyName: "SME Tech VN",
            companySlug: "sme-tech-vn",
          },
        }),
      });
    });

    await page.goto("/employer");
    await page.locator("#employerName").fill("Trần SME");
    await page.locator("#email").fill("founder.sme@gmail.com");
    await page.locator("#phone").fill("0912345678");
    await page.locator("#title").fill("Giám đốc");
    await page.locator("#password").fill("Strong@123");
    await page.locator("#confirmPassword").fill("Strong@123");
    await page.getByRole("button", { name: /Tiếp tục — Xác thực email/i }).click();

    await expect(
      page.getByRole("heading", { name: "Nhập mã xác thực OTP" }),
    ).toBeVisible();

    const otp = "888999";
    for (let i = 0; i < 6; i += 1) {
      await page.locator(`#otp-digit-${i}`).fill(otp[i]);
    }
    await page.getByRole("button", { name: "Xác thực & Sang Bước 2" }).click();

    await expect(page.locator("#companyName")).toBeVisible();
    await page.locator("#companyName").fill("SME Tech VN");
    await page.locator("#taxCode").fill("0123456789");
    await page.locator("#location").selectOption("TP. Hồ Chí Minh");

    // Upload GPKD giả lập -> kiểm tra header x-verified-email-token
    await page.locator('input[type="file"]').setInputFiles({
      name: "gpkd.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 mock"),
    });
    await expect.poll(() => capturedUploadToken).toBe("emp-verified-jwt-123");

    await page.locator('input[type="checkbox"]').check();
    await page
      .getByRole("button", { name: /Hoàn tất đăng ký|Gửi hồ sơ/i })
      .click();

    await expect
      .poll(() => capturedRegisterPayload?.verifiedEmailToken)
      .toBe("emp-verified-jwt-123");
    await expect(page.getByText(/SME Tech VN/)).toBeVisible();

    // Kiểm tra Admin KYB hiển thị cảnh báo "Email cá nhân" cho NTD dùng Gmail
    await setupAdminDashboardMocks(page);
    await mockAuthSession(page, {
      id: "admin-1",
      name: "Admin ViecNgon",
      email: "admin@viecngon.vn",
      role: "ADMIN",
    });
    await page.route(/\/admin\/users/, (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (
        req.resourceType() === "document" ||
        Boolean(req.headers()["rsc"]) ||
        url.port === "3100" ||
        url.port === "3000"
      ) {
        return route.continue();
      }
      if (url.pathname === "/admin/users/tk-emp-1") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            maTaiKhoan: "tk-emp-1",
            email: "founder.sme@gmail.com",
            tenNguoiDung: "Trần SME",
            sdt: "0912345678",
            provider: "LOCAL",
            vaiTro: "NHATUYENDUNG",
            trangThai: "CHUAKICHHOAT",
            ngayTao: "2026-12-09T07:00:00.000Z",
            ngayCapNhat: "2026-12-09T07:00:00.000Z",
            avatarUrl: null,
            companyName: "SME Tech VN",
            companySlug: "sme-tech-vn",
            candidateProfile: null,
            recruiterProfile: {
              maNTD: "ntd-1",
              hoTen: "Trần SME",
              chucVu: "Giám đốc",
              vaiTroTrongCongTy: "OWNER",
              maCongTy: "cty-1",
              tenCongTy: "SME Tech VN",
              slug: "sme-tech-vn",
              logoUrl: null,
              thanhPho: "TP. Hồ Chí Minh",
              maSoThue: "0123456789",
              giayPhepKdUrl:
                "https://res.cloudinary.com/demo/image/upload/gpkd-test.pdf",
              trangThaiXacThuc: "CHO_XAC_THUC",
              emailVerified: true,
              isCorporateEmail: false,
              jobsCount: 0,
            },
            recentNotifications: [],
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              maTaiKhoan: "tk-emp-1",
              email: "founder.sme@gmail.com",
              tenNguoiDung: "Trần SME",
              sdt: "0912345678",
              provider: "LOCAL",
              vaiTro: "NHATUYENDUNG",
              trangThai: "CHUAKICHHOAT",
              ngayTao: "2026-12-09T07:00:00.000Z",
              ngayCapNhat: "2026-12-09T07:00:00.000Z",
              avatarUrl: null,
              companyName: "SME Tech VN",
              companySlug: "sme-tech-vn",
            },
          ],
          meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
          summary: {
            total: 1,
            active: 0,
            locked: 0,
            unactivated: 1,
            admins: 0,
            candidates: 0,
            recruiters: 1,
          },
        }),
      });
    });

    await page.goto("/admin/users");
    await page
      .getByRole("button", { name: "Xem chi tiết founder.sme@gmail.com" })
      .click();
    await expect(page.getByText("Email cá nhân")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
