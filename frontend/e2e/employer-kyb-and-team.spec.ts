import { expect, test, type Route } from "@playwright/test";
import { mockAuthSession } from "./helpers/mockAuth";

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

test.describe("Luồng C: KYB Doanh nghiệp & Quản trị đội ngũ HR", () => {
  test("Simple: /employer/pending-approval hiển thị lý do từ chối KYB & nộp lại, và /company/[slug] hiện huy hiệu Đã xác thực", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, {
      id: "tk-pending-hr",
      email: "founder@kybtech.vn",
      name: "Nguyễn Founder",
      role: "NHATUYENDUNG",
      status: "CHUAKICHHOAT",
    });

    let kybResubmitBody: Record<string, unknown> | null = null;
    await page.route("**/recruiter/kyb-status", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accountStatus: "CHUAKICHHOAT",
          email: "founder@kybtech.vn",
          emailVerified: false,
          isCorporateEmail: true,
          companyId: "ct-kyb-1",
          companyName: "KYB Tech Vietnam",
          companySlug: "kyb-tech-vietnam",
          taxCode: "0123456789",
          businessLicenseUrl: "https://cdn.viecngon.vn/gpkd-old.pdf",
          kybStatus: "TU_CHOI",
          rejectionReason: "Ảnh GPKD bị thiếu dấu giáp lai",
          verifiedAt: null,
        }),
      });
    });

    let resendEmailPayload: Record<string, unknown> | null = null;
    await page.route("**/auth/resend-verification", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      resendEmailPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Đã gửi lại email xác nhận!",
          cooldownSeconds: 60,
        }),
      });
    });

    await page.route("**/recruiter/kyb-resubmit", async (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      kybResubmitBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accountStatus: "CHUAKICHHOAT",
          email: "founder@kybtech.vn",
          emailVerified: true,
          isCorporateEmail: true,
          companyId: "ct-kyb-1",
          companyName: "KYB Tech Vietnam",
          companySlug: "kyb-tech-vietnam",
          taxCode: "0987654321",
          businessLicenseUrl: "https://cdn.viecngon.vn/gpkd-old.pdf",
          kybStatus: "CHO_XAC_THUC",
          rejectionReason: null,
          verifiedAt: null,
        }),
      });
    });

    await page.goto("/employer/pending-approval");
    await expect(
      page.getByRole("heading", { name: "KYB Tech Vietnam" }),
    ).toBeVisible();
    await expect(page.getByText("Email doanh nghiệp")).toBeVisible();
    await expect(
      page.getByText(/Ảnh GPKD bị thiếu dấu giáp lai/i),
    ).toBeVisible();

    const resendBtn = page.getByRole("button", {
      name: "Gửi lại email xác nhận",
    });
    await resendBtn.click();
    await expect.poll(() => resendEmailPayload).toEqual({
      email: "founder@kybtech.vn",
    });
    await expect(
      page.getByText(/Đã gửi lại email xác nhận lúc \d{2}:\d{2}/i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Gửi lại sau (59|60)s/ }),
    ).toBeDisabled();

    // Giữ nguyên cooldown sau F5
    await page.reload();
    await expect(
      page.getByRole("button", { name: /Gửi lại sau \d+s/ }),
    ).toBeDisabled();

    await page.locator("#kyb-tax-code").fill("0987654321");
    await page.getByRole("button", { name: "Nộp lại hồ sơ KYB" }).click();

    await expect.poll(() => kybResubmitBody).toMatchObject({
      taxCode: "0987654321",
      businessLicenseUrl: "https://cdn.viecngon.vn/gpkd-old.pdf",
    });
    await expect(
      page.getByText("Đang chờ Quản trị viên duyệt"),
    ).toBeVisible();

    // Verify public verified badge on /company/[slug]
    await page.route("**/company/verified-corp", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "ct-ver-1",
          name: "Verified Corp VN",
          logo: null,
          location: "Hà Nội",
          citiesDisplay: "Hà Nội",
          website: "https://verified.vn",
          slug: "verified-corp",
          description: "<p>Công ty chuẩn KYB</p>",
          benefits: null,
          skills: ["TypeScript"],
          aboutMe: null,
          city: "Hà Nội",
          companyModel: "Product",
          industry: "Software",
          size: "50-150",
          country: "Việt Nam",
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
          followerCount: 12,
          isVerified: true,
        }),
      });
    });

    await page.goto("/company/verified-corp");
    await expect(
      page.getByText("Doanh nghiệp đã xác thực").first(),
    ).toBeVisible();
    // Tài khoản NTD không thấy nút Theo dõi công ty
    await expect(
      page.getByRole("button", { name: "Theo dõi" }),
    ).toHaveCount(0);

    // Tài khoản NTD xem trang chi tiết job chỉ ở chế độ xem trước
    await page.route("**/job/senior-nextjs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "job-preview-1",
          title: "Senior Next.js Developer",
          slug: "senior-nextjs",
          salaryDisplay: "40 triệu",
          location: "Hà Nội",
          type: "Full-time",
          workModel: "Hybrid",
          views: 10,
          status: "DA_DUYET",
          skills: ["Next.js"],
          description: "<p>Mô tả công việc</p>",
          requirements: null,
          benefits: "",
          postedAt: "2026-12-06T08:00:00.000Z",
          updatedAt: "2026-12-06T08:00:00.000Z",
          deadline: null,
          experience: 3,
          level: "Senior",
          salaryMin: null,
          salaryMax: null,
          company: {
            id: "ct-ver-1",
            name: "Verified Corp VN",
            slug: "verified-corp",
            logo: null,
            companyModel: "Product",
            industry: "Software",
            size: "50-150",
            country: "Việt Nam",
            workingTime: null,
            otPolicy: null,
            website: null,
            isVerified: true,
          },
        }),
      });
    });
    await page.route("**/job/senior-nextjs/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.goto("/jobs/senior-nextjs");
    await expect(
      page.getByText(/Chế độ xem trước · Tài khoản Nhà tuyển dụng không thể ứng tuyển/i),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ứng tuyển ngay" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Lưu việc làm" }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Medium: /employer-settings cập nhật hồ sơ HR đồng bộ và đổi mật khẩu", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, {
      id: "tk-hr-1",
      email: "lead@techcorp.vn",
      name: "Trần HR",
      role: "NHATUYENDUNG",
      status: "HOATDONG",
    });

    await page.route("**/recruiter/notifications*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], total: 0, unreadCount: 0, count: 0 }),
      });
    });
    await page.route("**/campaigns*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.route("**/recruiter/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          recruiterId: "ntd-1",
          accountId: "tk-hr-1",
          companyId: "ct-1",
          companyRole: "OWNER",
          account: {
            email: "lead@techcorp.vn",
            userName: "Trần HR",
            phoneNumber: "0912345678",
            title: "HR Lead",
            isCorporateEmail: true,
          },
          company: {
            name: "TechCorp VN",
            legalName: null,
            slug: "techcorp-vn",
            description: null,
            logo: null,
            website: null,
            address: null,
            city: "Hà Nội",
            industry: null,
            size: null,
          },
          statistics: { totalJobs: 1, totalViews: 10, totalApplications: 2 },
          recentApplicants: [],
          jobs: { count: 1, list: [] },
        }),
      });
    });

    let accountPatchBody: Record<string, unknown> | null = null;
    await page.route("**/recruiter/account", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      accountPatchBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Cập nhật thông tin tài khoản HR thành công.",
          account: {
            email: "lead@techcorp.vn",
            hoTen: "Trần Minh HR",
            chucVu: "Head of Talent",
            soDienThoai: "0988777666",
          },
        }),
      });
    });

    let changePasswordBody: Record<string, unknown> | null = null;
    await page.route("**/auth/change-password", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      changePasswordBody = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Đổi mật khẩu thành công!" }),
      });
    });

    await page.goto("/employer-settings");
    await expect(page.getByText("Email doanh nghiệp")).toBeVisible();

    await page.locator("#hr-account-fullname").fill("Trần Minh HR");
    await page.locator("#hr-account-title").fill("Head of Talent");
    await page.locator("#hr-account-phone").fill("0988777666");
    await page
      .getByRole("button", { name: "Lưu thông tin tài khoản" })
      .click();

    await expect.poll(() => accountPatchBody).toEqual({
      hoTen: "Trần Minh HR",
      chucVu: "Head of Talent",
      soDienThoai: "0988777666",
    });

    await page.locator("#hr-current-password").fill("OldPass123!");
    await page.locator("#hr-new-password").fill("NewPass123!");
    await page.locator("#hr-confirm-password").fill("NewPass123!");
    await page.getByRole("button", { name: "Cập nhật mật khẩu" }).click();

    await expect.poll(() => changePasswordBody).toEqual({
      matKhauCu: "OldPass123!",
      matKhauMoi: "NewPass123!",
    });
    expect(errors).toEqual([]);
  });

  test("Complex: /employer-permissions mời HR theo giới hạn gói, thu hồi lời mời, chuyển giao tin khi vô hiệu hóa HR & /employer/accept-invite", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, {
      id: "tk-owner",
      email: "owner@acme.vn",
      name: "Nguyễn Owner",
      role: "NHATUYENDUNG",
      status: "HOATDONG",
    });

    await page.route("**/recruiter/notifications*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], total: 0, unreadCount: 0, count: 0 }),
      });
    });
    await page.route("**/campaigns*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/recruiter/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          recruiterId: "hr-owner",
          accountId: "tk-owner",
          companyId: "ct-acme",
          companyRole: "OWNER",
          account: {
            email: "owner@acme.vn",
            userName: "Nguyễn Owner",
            phoneNumber: null,
          },
          company: {
            name: "Acme Tech",
            legalName: null,
            slug: "acme-tech",
            description: null,
            logo: null,
            website: null,
            address: null,
            city: "Hà Nội",
            industry: null,
            size: null,
          },
          statistics: { totalJobs: 3, totalViews: 100, totalApplications: 10 },
          recentApplicants: [],
          jobs: { count: 3, list: [] },
        }),
      });
    });

    const teamMembers = [
      {
        maNTD: "hr-owner",
        maTaiKhoan: "tk-owner",
        hoTen: "Nguyễn Owner",
        email: "owner@acme.vn",
        sdt: null,
        chucVu: "CTO",
        vaiTroTrongCongTy: "OWNER",
        accountStatus: "HOATDONG",
        isCurrentUser: true,
        isCorporateEmail: true,
        activeJobsCount: 1,
        totalJobsCount: 1,
        unreviewedApplicationsCount: 0,
        totalApplicationsCount: 2,
        todayInterviewsCount: 0,
      },
      {
        maNTD: "hr-2",
        maTaiKhoan: "tk-hr-2",
        hoTen: "Lê Recruiter",
        email: "hr2@acme.vn",
        sdt: null,
        chucVu: "IT Recruiter",
        vaiTroTrongCongTy: "RECRUITER",
        accountStatus: "HOATDONG",
        isCurrentUser: false,
        isCorporateEmail: true,
        activeJobsCount: 2,
        totalJobsCount: 3,
        unreviewedApplicationsCount: 4,
        totalApplicationsCount: 6,
        todayInterviewsCount: 1,
      },
    ];
    let invites: Array<Record<string, unknown>> = [];

    await page.route("**/recruiter/team", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const activeMembers = teamMembers.filter(
        (m) => m.accountStatus === "HOATDONG",
      ).length;
      const usedSeats = activeMembers + invites.length;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          companyName: "Acme Tech",
          summary: {
            totalMembers: teamMembers.length,
            activeMembers,
            ownersCount: 1,
            totalActiveJobs: 3,
            totalUnreviewedApplications: 4,
            totalTodayInterviews: 1,
          },
          members: teamMembers,
          seatQuota: {
            tierLevel: 3,
            tierName: "VIP",
            maxSeats: 3,
            activeMembers,
            pendingInvites: invites.length,
            usedSeats,
            canInviteMore: usedSeats < 3,
          },
          pendingInvites: invites,
        }),
      });
    });

    let invitePayload: Record<string, unknown> | null = null;
    await page.route("**/recruiter/team/invites", async (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      invitePayload = route.request().postDataJSON() as Record<string, unknown>;
      const newInv = {
        id: "inv-new-1",
        email: String(invitePayload.email),
        role: "RECRUITER",
        status: "PENDING",
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        invitedByName: "Nguyễn Owner",
      };
      invites = [newInv];
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(newInv),
      });
    });

    await page.route("**/recruiter/team/invites/inv-new-1", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      invites = [];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Đã thu hồi lời mời." }),
      });
    });

    let deactivatePayload: Record<string, unknown> | null = null;
    await page.route("**/recruiter/team/hr-2/deactivate", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      deactivatePayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      teamMembers[1].accountStatus = "KHOA";
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Đã chuyển giao 3 tin tuyển dụng và vô hiệu hóa nhân sự.",
          transferredJobsCount: 3,
        }),
      });
    });

    await page.goto("/employer-permissions");
    await expect(
      page.getByText("Giới hạn tài khoản HR: 2/3 ghế"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Mời HR qua Email" }).click();
    await page.locator("#invite-hr-email").fill("newhr@acme.vn");
    await page.getByRole("button", { name: "Gửi lời mời (24h)" }).click();

    await expect.poll(() => invitePayload).toEqual({ email: "newhr@acme.vn" });
    await expect(page.getByText("newhr@acme.vn")).toBeVisible();
    await expect(
      page.getByText("Giới hạn tài khoản HR: 3/3 ghế"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Thu hồi" }).click();
    await expect(page.getByText("newhr@acme.vn")).toHaveCount(0);

    await page.getByRole("button", { name: "Vô hiệu hóa Lê Recruiter" }).click();
    await expect(
      page.getByText(/đang phụ trách 3 tin tuyển dụng/i),
    ).toBeVisible();
    await page.locator("#handover-target").selectOption("hr-owner");
    await page
      .getByRole("button", { name: "Chuyển giao & Vô hiệu hóa" })
      .click();

    await expect.poll(() => deactivatePayload).toMatchObject({
      handoverToNtdId: "hr-owner",
    });

    // Accept Invite public page
    await page.route("**/auth/employer-invite/tok-24h", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          email: "newhr@acme.vn",
          companyName: "Acme Tech",
          invitedByName: "Nguyễn Owner",
          expiresAt: new Date(Date.now() + 23 * 3600 * 1000).toISOString(),
        }),
      });
    });

    let acceptBody: Record<string, unknown> | null = null;
    await page.route("**/auth/employer-invite/accept", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      acceptBody = route.request().postDataJSON() as Record<string, unknown>;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Kích hoạt tài khoản nhân sự HR thành công!",
          user: {
            id: "tk-newhr",
            email: "newhr@acme.vn",
            name: "Phạm Recruiter",
            role: "NHATUYENDUNG",
            status: "HOATDONG",
          },
        }),
      });
    });

    await page.goto("/employer/accept-invite?token=tok-24h");
    await expect(page.getByText("Gia nhập Acme Tech")).toBeVisible();
    await page.locator("#invite-fullname").fill("Phạm Recruiter");
    await page.locator("#invite-title").fill("Senior TA");
    await page.locator("#invite-phone").fill("0912345678");
    await page.locator("#invite-password").fill("StrongPass1!");
    await page.locator("#invite-confirm-password").fill("StrongPass1!");
    await page
      .getByRole("button", { name: /Kích hoạt tài khoản HR/i })
      .click();

    await expect.poll(() => acceptBody).toMatchObject({
      token: "tok-24h",
      fullName: "Phạm Recruiter",
      title: "Senior TA",
      phone: "0912345678",
    });
    expect(errors).toEqual([]);
  });
});
