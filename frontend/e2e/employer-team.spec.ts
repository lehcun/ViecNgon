import { test, expect, type Page } from "@playwright/test";
import type {
  CompanyTeamOverviewResponse,
  EmployerCompanyRole,
} from "@viecngon/types";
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
        statistics: { totalJobs: 3, totalViews: 50, totalApplications: 10 },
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

  await page.route("**/notifications**", (route) =>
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
        limit: 5,
        totalPages: 1,
      }),
    }),
  );
}

function buildTeamFixture(): CompanyTeamOverviewResponse {
  return {
    companyName: "FPT Software",
    summary: {
      totalMembers: 3,
      activeMembers: 2,
      ownersCount: 1,
      totalActiveJobs: 5,
      totalUnreviewedApplications: 7,
      totalTodayInterviews: 2,
    },
    members: [
      {
        maNTD: "hr-owner",
        maTaiKhoan: "tk-owner-1",
        hoTen: "Trần Hoàng Owner",
        email: "owner@viecngon.vn",
        sdt: "0909999999",
        chucVu: "Head of HR",
        vaiTroTrongCongTy: "OWNER",
        accountStatus: "HOATDONG",
        isCurrentUser: true,
        activeJobsCount: 2,
        totalJobsCount: 3,
        unreviewedApplicationsCount: 3,
        totalApplicationsCount: 12,
        todayInterviewsCount: 1,
      },
      {
        maNTD: "hr-1",
        maTaiKhoan: "tk-hr-1",
        hoTen: "Lê Thảo HR",
        email: "thao@viecngon.vn",
        sdt: "0901234567",
        chucVu: "Tech Recruiter",
        vaiTroTrongCongTy: "RECRUITER",
        accountStatus: "HOATDONG",
        isCurrentUser: false,
        activeJobsCount: 3,
        totalJobsCount: 4,
        unreviewedApplicationsCount: 4,
        totalApplicationsCount: 18,
        todayInterviewsCount: 1,
      },
      {
        maNTD: "hr-locked",
        maTaiKhoan: "tk-locked",
        hoTen: "Nguyễn Văn Khóa",
        email: "locked@viecngon.vn",
        sdt: null,
        chucVu: "Junior HR",
        vaiTroTrongCongTy: "RECRUITER",
        accountStatus: "KHOA",
        isCurrentUser: false,
        activeJobsCount: 0,
        totalJobsCount: 2,
        unreviewedApplicationsCount: 0,
        totalApplicationsCount: 5,
        todayInterviewsCount: 0,
      },
    ],
  };
}

test.describe("Employer Company HR Team Tab", () => {
  test("[Đơn giản] OWNER mở /employer-permissions mặc định vào tab Đội ngũ HR công ty, thấy KPI và khối lượng từng HR", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await mockCommonEmployerApis(page, "OWNER");
    await page.route("**/recruiter/team", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildTeamFixture()),
      }),
    );

    await page.goto("/employer-permissions");

    await expect(
      page.getByRole("tab", { name: "Đội ngũ HR công ty" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("heading", { name: "Đội ngũ HR công ty" }),
    ).toBeVisible();

    await expect(page.getByText("Tổng nhân sự HR")).toBeVisible();
    await expect(
      page.locator("table").getByText("Trần Hoàng Owner"),
    ).toBeVisible();
    await expect(page.locator("table").getByText("Lê Thảo HR")).toBeVisible();
    await expect(page.getByText("4 chưa xem")).toBeVisible();

    const ownerRow = page.locator("tbody tr").nth(0);
    await expect(
      ownerRow.getByRole("link", { name: "Xem tin" }),
    ).toHaveAttribute("href", "/employer-jobs");
    await expect(
      ownerRow.getByRole("link", { name: "Ứng viên" }),
    ).toHaveAttribute("href", "/applications");
    await expect(
      ownerRow.getByRole("link", { name: "3 chưa xem" }),
    ).toHaveAttribute("href", "/applications?status=CHO_DUYET&quick=unreviewed");

    const memberRow = page.locator("tbody tr").nth(1);
    const expectedQuery =
      "scope=company&ownerHrId=hr-1&ownerHrName=L%C3%AA%20Th%E1%BA%A3o%20HR";
    await expect(
      memberRow.getByRole("link", { name: "Xem tin" }),
    ).toHaveAttribute("href", `/employer-jobs?${expectedQuery}`);
    await expect(
      memberRow.getByRole("link", { name: "Ứng viên" }),
    ).toHaveAttribute("href", `/applications?${expectedQuery}`);
    await expect(
      memberRow.getByRole("link", { name: "4 chưa xem" }),
    ).toHaveAttribute(
      "href",
      `/applications?${expectedQuery}&status=CHO_DUYET&quick=unreviewed`,
    );

    await page.route("**/applications/employer*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            applicationId: "app-owner",
            candidateId: "uv-1",
            candidateName: "Ứng viên của Owner",
            avatarUrl: null,
            contactEmail: "uv1@vn.vn",
            jobId: "j-owner",
            jobTitle: "Job Owner",
            jobStatus: "DANG_TUYEN",
            isJobActive: true,
            appliedAt: "2026-12-04T02:00:00.000Z",
            status: "CHO_DUYET",
            cvUrl: null,
            aiMatchScore: 80,
            ownerHrId: "hr-owner",
            ownerHrName: "Trần Hoàng Owner",
            isOwnedByCurrentHr: true,
          },
          {
            applicationId: "app-thao",
            candidateId: "uv-2",
            candidateName: "Ứng viên của Thảo",
            avatarUrl: null,
            contactEmail: "uv2@vn.vn",
            jobId: "j-thao",
            jobTitle: "Job Thảo",
            jobStatus: "DANG_TUYEN",
            isJobActive: true,
            appliedAt: "2026-12-04T03:00:00.000Z",
            status: "CHO_DUYET",
            cvUrl: null,
            aiMatchScore: 91,
            ownerHrId: "hr-1",
            ownerHrName: "Lê Thảo HR",
            isOwnedByCurrentHr: false,
          },
        ]),
      }),
    );

    await memberRow.getByRole("link", { name: "4 chưa xem" }).click();
    await expect(page).toHaveURL(/ownerHrId=hr-1/);
    await expect(
      page.getByText("Đang lọc hồ sơ của HR: Lê Thảo HR"),
    ).toBeVisible();
    await expect(page.getByText("Ứng viên của Thảo")).toBeVisible();
    await expect(page.getByText("Ứng viên của Owner")).toHaveCount(0);

    await page.getByRole("link", { name: "Bỏ lọc HR" }).click();
    await expect(page).not.toHaveURL(/ownerHrId=/);
    await expect(page.getByText("Ứng viên của Owner")).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[Trung bình] OWNER tìm kiếm HR và lọc theo trạng thái tài khoản Đã khóa", async ({
    page,
  }) => {
    await mockCommonEmployerApis(page, "OWNER");
    await page.route("**/recruiter/team", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildTeamFixture()),
      }),
    );

    await page.goto("/employer-permissions");

    await page.getByPlaceholder("Tìm theo tên, email, chức vụ...").fill("Thảo");
    await expect(page.locator("table").getByText("Lê Thảo HR")).toBeVisible();
    await expect(
      page.locator("table").getByText("Trần Hoàng Owner"),
    ).toHaveCount(0);

    await page.getByPlaceholder("Tìm theo tên, email, chức vụ...").fill("");
    await page
      .getByLabel("Lọc theo trạng thái tài khoản")
      .selectOption("KHOA");
    await expect(page.getByText("Nguyễn Văn Khóa")).toBeVisible();
    await expect(page.getByText("Lê Thảo HR")).toHaveCount(0);
  });

  test("[Phức tạp] RECRUITER mặc định mở Bảng phân quyền & Hướng dẫn, bấm sang tab Đội ngũ bị chặn nhẹ và không gọi API /recruiter/team", async ({
    page,
  }) => {
    await mockCommonEmployerApis(page, "RECRUITER", "Lê Thảo HR");

    let teamApiCalls = 0;
    await page.route("**/recruiter/team", (route) => {
      teamApiCalls += 1;
      return route.fulfill({ status: 403, body: "{}" });
    });

    await page.goto("/employer-permissions");

    await expect(
      page.getByRole("tab", { name: "Bảng phân quyền & Hướng dẫn" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByText("Bảng ma trận phân quyền chi tiết"),
    ).toBeVisible();

    await page.getByRole("tab", { name: "Đội ngũ HR công ty" }).click();
    await expect(
      page.getByText("Khu vực dành riêng cho Quản trị viên công ty (OWNER)"),
    ).toBeVisible();
    expect(teamApiCalls).toBe(0);

    await page
      .getByRole("button", { name: "Xem Bảng phân quyền & Hướng dẫn" })
      .click();
    await expect(
      page.getByText("Bảng ma trận phân quyền chi tiết"),
    ).toBeVisible();
  });
});
