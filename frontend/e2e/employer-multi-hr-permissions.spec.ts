import { test, expect, type Page } from "@playwright/test";
import type { EmployerCompanyRole, EmployerJobListItem } from "@viecngon/types";
import { mockAuthSession } from "./helpers/mockAuth";

async function mockCommonEmployerApis(
  page: Page,
  companyRole: EmployerCompanyRole,
  hrName = "Trần Hoàng Owner",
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
          name: "ViecNgon Tech JSC",
          legalName: "Công ty Cổ phần ViecNgon",
          slug: "viecngon-tech-jsc",
          description: "Công nghệ tuyển dụng IT",
          logo: null,
          website: "https://viecngon.vn",
          address: "Quận 1, TP.HCM",
          city: "TP.HCM",
          industry: "Phần mềm",
          size: "100-500",
        },
        statistics: {
          totalJobs: 2,
          totalViews: 120,
          totalApplications: 5,
        },
        recentApplicants: [],
        jobs: { count: 2, list: [] },
      }),
    }),
  );

  await page.route("**/campaigns/my-campaigns", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          maMua: "camp-1",
          tieuDe: "Gói Diamond Công ty",
          giaTaiThoiDiemMua: 4500000,
          soLuotConLai: 8,
          soLuotBanDau: 10,
          ngayBatDau: "2026-12-01T00:00:00.000Z",
          ngayKetThuc: "2027-01-01T00:00:00.000Z",
          trangThai: "DANG_CHAY",
          tenGoi: "Gói Diamond",
          priorityLevel: 4,
          badgeType: "DIAMOND",
        },
      ]),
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

function buildEmployerJob(
  overrides: Partial<EmployerJobListItem>,
): EmployerJobListItem {
  return {
    id: "job-owner-1",
    slug: "senior-frontend-nextjs",
    title: "Senior Frontend Engineer (Next.js)",
    status: "DA_DUYET",
    isExpired: false,
    city: "TP.HCM",
    jobType: "Full-time",
    workModel: "Hybrid",
    level: "Senior",
    experienceYears: 3,
    minSalary: 25000000,
    maxSalary: 40000000,
    salaryDisplay: "25 - 40 triệu",
    postedAt: "2026-12-01T00:00:00.000Z",
    deadline: "2027-01-31T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    applicationsCount: 4,
    views: 85,
    skills: [{ id: "sk-1", name: "Next.js" }],
    branch: null,
    ownerHrId: "hr-owner",
    ownerHrName: "Trần Hoàng Owner",
    isOwnedByCurrentHr: true,
    ...overrides,
  };
}

test.describe("Employer Multi-HR Isolation & Permissions", () => {
  test("[Đơn giản] Trang Hướng dẫn & Bảng phân quyền hiển thị vai trò OWNER, ma trận quyền và quy trình 3 bước", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await mockCommonEmployerApis(page, "OWNER");
    await page.route("**/recruiter/team", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          companyName: "ViecNgon Tech JSC",
          summary: {
            totalMembers: 1,
            activeMembers: 1,
            ownersCount: 1,
            totalActiveJobs: 2,
            totalUnreviewedApplications: 0,
            totalTodayInterviews: 0,
          },
          members: [],
        }),
      }),
    );
    await page.goto("/employer-permissions");

    await page.getByRole("tab", { name: "Bảng phân quyền & Hướng dẫn" }).click();

    await expect(
      page.getByRole("heading", {
        name: "Hướng dẫn & Bảng phân quyền Nhà tuyển dụng",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Quản trị viên công ty (OWNER)").first(),
    ).toBeVisible();
    await expect(
      page.getByText("Bảng ma trận phân quyền chi tiết"),
    ).toBeVisible();
    await expect(
      page.getByText("Chuyển người phụ trách (Bàn giao tin)"),
    ).toBeVisible();
    await expect(
      page.getByText("Mua gói dịch vụ & cấu hình Banner Nổi bật"),
    ).toBeVisible();
    await expect(
      page.getByText("Quy trình 3 bước vận hành chống xung đột HR"),
    ).toBeVisible();
    await expect(
      page.getByText("Cô lập dữ liệu theo HR phụ trách"),
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[Trung bình] OWNER bật phạm vi Toàn công ty trên /employer-jobs, thấy Chỉ đọc và bàn giao tin sang HR khác", async ({
    page,
  }) => {
    await mockCommonEmployerApis(page, "OWNER");

    let memberJobOwner = {
      ownerHrId: "hr-2",
      ownerHrName: "Lê Minh HR",
      isOwnedByCurrentHr: false,
    };
    let capturedReassignTarget: string | null = null;

    await page.route("**/employer/jobs/company-hrs", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            maNTD: "hr-owner",
            maTaiKhoan: "tk-owner-1",
            hoTen: "Trần Hoàng Owner",
            email: "owner@viecngon.vn",
            chucVu: "Head of Talent",
            vaiTroTrongCongTy: "OWNER",
          },
          {
            maNTD: "hr-2",
            maTaiKhoan: "tk-hr-2",
            hoTen: "Lê Minh HR",
            email: "minh.hr@viecngon.vn",
            chucVu: "Tech Recruiter",
            vaiTroTrongCongTy: "RECRUITER",
          },
          {
            maNTD: "hr-target",
            maTaiKhoan: "tk-hr-3",
            hoTen: "Nguyễn An HR",
            email: "an.hr@viecngon.vn",
            chucVu: "Senior Recruiter",
            vaiTroTrongCongTy: "RECRUITER",
          },
        ]),
      }),
    );

    await page.route("**/employer/jobs/*/reassign", async (route) => {
      const body = route.request().postDataJSON() as { targetMaNTD?: string };
      capturedReassignTarget = body?.targetMaNTD ?? null;
      memberJobOwner = {
        ownerHrId: "hr-target",
        ownerHrName: "Nguyễn An HR",
        isOwnedByCurrentHr: false,
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Đã chuyển người phụ trách tin tuyển dụng sang Nguyễn An HR.",
          jobId: "job-member-1",
          ownerHrId: "hr-target",
          ownerHrName: "Nguyễn An HR",
        }),
      });
    });

    await page.route("**/employer/jobs?*", (route) => {
      const url = new URL(route.request().url());
      const scope = url.searchParams.get("scope") === "company" ? "company" : "mine";
      const ownerJob = buildEmployerJob({});
      const memberJob = buildEmployerJob({
        id: "job-member-1",
        slug: "backend-nestjs-engineer",
        title: "Backend NestJS Engineer",
        ...memberJobOwner,
      });

      const list = scope === "company" ? [ownerJob, memberJob] : [ownerJob];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: list,
          meta: { total: list.length, page: 1, limit: 10, totalPages: 1 },
          countsByStatus: {
            ALL: list.length,
            DA_DUYET: list.length,
            CHO_DUYET: 0,
            HET_HAN: 0,
            DA_AN: 0,
            TU_CHUOI: 0,
            NHAP: 0,
          },
          companyRole: "OWNER",
          scope,
        }),
      });
    });

    await page.goto("/employer-jobs");
    await expect(
      page.getByText("Senior Frontend Engineer (Next.js)"),
    ).toBeVisible();
    await expect(page.getByText("Backend NestJS Engineer")).toBeHidden();

    await page.getByRole("button", { name: "Toàn công ty" }).click();
    await expect(page).toHaveURL(/scope=company/);

    const memberRow = page.locator("tr").filter({
      hasText: "Backend NestJS Engineer",
    });
    await expect(memberRow).toBeVisible();
    await expect(memberRow.getByText("Phụ trách: Lê Minh HR")).toBeVisible();
    await expect(memberRow.getByText("Chỉ đọc")).toBeVisible();

    await memberRow.getByRole("button", { name: "Bàn giao" }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByText("Chuyển người phụ trách tin tuyển dụng"),
    ).toBeVisible();

    await dialog.getByText("Nguyễn An HR").click();
    await dialog
      .getByRole("button", { name: "Xác nhận bàn giao" })
      .click();

    await expect.poll(() => capturedReassignTarget).toBe("hr-target");
    await expect(memberRow.getByText("Phụ trách: Nguyễn An HR")).toBeVisible();
  });

  test("[Phức tạp] RECRUITER bị cô lập scope/giới hạn mua gói và OWNER xem chi tiết ứng viên HR khác ở chế độ Chỉ đọc", async ({
    page,
  }) => {
    // 1. Kiểm tra RECRUITER không thấy toggle Toàn công ty & bị khóa mua gói ở /pricing
    await mockCommonEmployerApis(page, "RECRUITER", "Lê Minh HR");

    await page.route("**/employer/jobs?*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            buildEmployerJob({
              id: "job-recruiter-1",
              title: "QA Automation Engineer",
              ownerHrId: "hr-recruiter-1",
              ownerHrName: "Lê Minh HR",
              isOwnedByCurrentHr: true,
            }),
          ],
          meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
          countsByStatus: {
            ALL: 1,
            DA_DUYET: 1,
            CHO_DUYET: 0,
            HET_HAN: 0,
            DA_AN: 0,
            TU_CHUOI: 0,
            NHAP: 0,
          },
          companyRole: "RECRUITER",
          scope: "mine",
        }),
      }),
    );

    await page.route("**/campaigns/packages*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            maGoi: "pkg-pro",
            tieuDe: "Gói Pro",
            moTa: "Đăng 5 tin ưu tiên",
            gia: 1500000,
            thoiGianHieuLuc: 30,
            soLuotDangTin: 5,
            loaiQuangCao: "PRO",
            capDoUuTien: 2,
            loaiHuyHieu: "PRO",
            features: ["Ưu tiên hiển thị", "Huy hiệu Pro"],
          },
        ]),
      }),
    );

    await page.goto("/employer-jobs");
    await expect(page.getByText("QA Automation Engineer")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Toàn công ty" }),
    ).toBeHidden();

    await page.goto("/pricing");
    await expect(
      page.getByText(/Chỉ Quản trị viên công ty \(Owner\)/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Chọn Gói Pro/i }).first(),
    ).toBeDisabled();

    // 2. Kiểm tra OWNER xem chi tiết ứng viên do HR khác phụ trách -> Chỉ đọc + khóa thao tác
    await mockCommonEmployerApis(page, "OWNER");
    await page.route("**/applications/employer/don-member-1", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          applicationId: "don-member-1",
          appliedAt: "2026-12-02T08:00:00.000Z",
          status: "PHONG_VAN",
          coverLetter: "Tôi có 4 năm kinh nghiệm NestJS.",
          cvUrl: null,
          ownerHrId: "hr-2",
          ownerHrName: "Lê Minh HR",
          isOwnedByCurrentHr: false,
          jobId: "job-member-1",
          jobTitle: "Backend NestJS Engineer",
          companyName: "ViecNgon Tech JSC",
          candidateId: "uv-1",
          candidateName: "Phạm Quốc Bảo",
          avatarUrl: null,
          profession: "Backend Engineer",
          aboutMe: "Chuyên Node.js & SQL Server",
          contact: {
            email: "bao.pham@example.com",
            phoneNumber: "0908889999",
            address: "TP.HCM",
          },
          skills: [{ skillName: "NestJS", level: "Senior" }],
          experiences: [],
          educations: [],
        }),
      }),
    );

    await page.route("**/employer/applications/don-member-1/ai-analysis*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          matchScore: 86,
          summary: "Rất phù hợp với yêu cầu Backend NestJS.",
          analyzedAt: "2026-12-02T08:05:00.000Z",
          breakdown: {
            skillsScore: 90,
            experienceScore: 85,
            educationScore: 80,
            domainScore: 88,
          },
          strengths: ["Kinh nghiệm NestJS rõ ràng"],
          gaps: [],
        }),
      }),
    );

    await page.route("**/reviews/applications/don-member-1*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      }),
    );

    await page.goto("/applications/don-member-1");
    await expect(page.getByText(/Chế độ Chỉ đọc:/)).toBeVisible();
    await expect(page.getByText("Lê Minh HR").first()).toBeVisible();
    await expect(
      page.getByText("Sàng lọc & Đánh giá hồ sơ AI"),
    ).toBeVisible();
    await expect(page.getByText("Đánh giá ứng viên (0)")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Gửi Email" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Mời phỏng vấn" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Quét lại AI" }),
    ).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Thêm đánh giá" }),
    ).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Chuyển người phụ trách" }),
    ).toBeVisible();
  });
});
