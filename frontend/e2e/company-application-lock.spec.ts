import { expect, test, type Route } from "@playwright/test";
import type { AppliedJobItem, CompanyApplicationLock, JobDetailResponse } from "@viecngon/types";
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

function buildJobDetail(
  overrides: Partial<JobDetailResponse> = {},
): JobDetailResponse {
  return {
    id: "job-comp-a-2",
    title: "Frontend ReactJS (Công ty A)",
    slug: "frontend-react-comp-a",
    description: "<p>Phát triển giao diện web hiện đại với React và Next.js.</p>",
    requirements: "<p>Có kinh nghiệm TypeScript từ 2 năm.</p>",
    benefits: "<p>Thưởng tháng 13, bảo hiểm sức khỏe.</p>",
    salaryMin: 20000000,
    salaryMax: 35000000,
    salaryDisplay: "20 - 35 triệu",
    experience: 2,
    level: "Middle",
    location: "Đà Nẵng",
    type: "Full-time",
    workModel: "Hybrid",
    postedAt: "2026-12-01T00:00:00.000Z",
    deadline: null,
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
    views: 120,
    status: "DA_DUYET",
    skills: ["ReactJS", "TypeScript"],
    isApplied: false,
    applicationStatus: null,
    companyApplicationLock: null,
    company: {
      id: "comp-a",
      name: "Công ty Công nghệ Alpha",
      logo: null,
      slug: "cong-ty-cong-nghe-alpha",
      companyModel: "Product",
      industry: "Software",
      size: "100-500",
      country: "Việt Nam",
      workingTime: "Thứ 2 - Thứ 6",
      otPolicy: "Không OT",
      website: null,
    },
    ...overrides,
  };
}

const ACTIVE_LOCK: CompanyApplicationLock = {
  reason: "ACTIVE_APPLICATION",
  applicationId: "don-a-1",
  jobId: "job-comp-a-1",
  jobTitle: "Backend NestJS (Công ty A)",
  jobSlug: "backend-nestjs-comp-a",
  status: "CHO_DUYET",
  eligibleAt: null,
  message:
    'Bạn đang có hồ sơ ứng tuyển vị trí "Backend NestJS (Công ty A)" tại công ty này đang được xử lý. Vui lòng chờ kết quả hoặc rút đơn hiện tại trước khi ứng tuyển vị trí khác cùng công ty.',
};

const HIRED_LOCK: CompanyApplicationLock = {
  reason: "RECENTLY_HIRED",
  applicationId: "don-hired-1",
  jobId: "job-comp-a-0",
  jobTitle: "Tech Lead (Công ty A)",
  jobSlug: "tech-lead-comp-a",
  status: "DUOC_NHAN",
  eligibleAt: "2027-02-15T00:00:00.000Z",
  message:
    'Bạn vừa trúng tuyển vị trí "Tech Lead (Công ty A)" tại công ty này. Bạn có thể ứng tuyển vị trí khác tại đây từ ngày 15/02/2027.',
};

async function setupCommonCandidateRoutes(page: import("@playwright/test").Page) {
  await mockAuthSession(page, MOCK_CANDIDATE_USER);

  await page.route("**/candidate/profile", (route) => {
    if (isFrontendNextRequest(route)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(createMockCandidateProfile()),
    });
  });

  await page.route("**/candidate/saved-jobs*", (route) => {
    if (isFrontendNextRequest(route)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  await page.route("**/candidate/saved-job-ids*", (route) => {
    if (isFrontendNextRequest(route)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
    });
  });

  await page.route("**/candidate/followed-companies*", (route) => {
    if (isFrontendNextRequest(route)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([]),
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
}

test.describe("Company-Scope Application Lock", () => {
  test("Simple: hiển thị lock banner tại Chi tiết việc làm và Preview tìm việc khi cùng công ty đang có đơn xử lý", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await setupCommonCandidateRoutes(page);

    const appliedJobA = buildJobDetail({
      id: "job-comp-a-1",
      title: "Backend NestJS (Công ty A)",
      slug: "backend-nestjs-comp-a",
      isApplied: true,
      applicationStatus: "PHONG_VAN",
      companyApplicationLock: null,
    });
    const lockedJobB = buildJobDetail({ companyApplicationLock: ACTIVE_LOCK });

    await page.route("**/jobs?*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [lockedJobB, appliedJobA],
          meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
          total: 2,
          page: 1,
          totalPages: 1,
        }),
      });
    });

    await page.route("**/job/frontend-react-comp-a/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });

    await page.route("**/job/frontend-react-comp-a", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(lockedJobB),
      });
    });

    // 1. Trang Chi tiết việc làm (/jobs/:slug)
    await page.goto("/jobs/frontend-react-comp-a");
    const detailBanner = page.getByTestId("company-application-lock-banner");
    await expect(detailBanner).toBeVisible();
    await expect(detailBanner).toContainText("Đang có hồ sơ xử lý tại công ty này");
    await expect(detailBanner).toContainText("Backend NestJS (Công ty A)");
    await expect(detailBanner).toContainText("Đã ứng tuyển");
    await expect(
      detailBanner.getByRole("link", { name: /Xem hồ sơ đã nộp/i }),
    ).toHaveAttribute("href", "/my-jobs/applied?applicationId=don-a-1");
    await expect(
      page.getByRole("button", { name: /Ứng tuyển ngay/i }),
    ).toHaveCount(0);

    // 2. Trang Tìm việc (/jobs) — JobCard bên trái & Preview Pane bên phải
    await page.goto("/jobs");
    const lockedCard = page.locator("article").filter({
      hasText: "Frontend ReactJS (Công ty A)",
    });
    await expect(lockedCard).toContainText("Đang có đơn tại công ty này");

    const appliedCard = page.locator("article").filter({
      hasText: "Backend NestJS (Công ty A)",
    });
    await expect(appliedCard).toContainText("Đã ứng tuyển");

    const previewBanner = page.getByTestId("company-application-lock-banner");
    await expect(previewBanner).toBeVisible();
    await expect(previewBanner).toContainText("Backend NestJS (Công ty A)");
    await expect(
      previewBanner.getByRole("link", { name: /Xem hồ sơ đã nộp/i }),
    ).toHaveAttribute("href", "/my-jobs/applied?applicationId=don-a-1");

    // Chọn Job đã ứng tuyển ở cột trái -> Preview Pane hiển thị StatusBadge tiếng Việt
    await appliedCard.click();
    const appliedLink = page.getByRole("link", { name: /Đã ứng tuyển.*Phỏng vấn/i });
    await expect(appliedLink).toBeVisible();
    await expect(appliedLink).toHaveAttribute("href", "/my-jobs/applied");

    expect(errors).toEqual([]);
  });

  test("Guest: khách chưa đăng nhập bấm Ứng tuyển ngay ở Preview Pane chuyển sang /login kèm callbackUrl", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/auth/me", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ message: "Unauthorized" }),
      });
    });

    await page.route("**/jobs?*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [buildJobDetail()],
          meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
          total: 1,
          page: 1,
          totalPages: 1,
        }),
      });
    });

    await page.goto("/jobs");
    await page.getByRole("button", { name: /Ứng tuyển ngay/i }).click();
    await expect(page).toHaveURL(
      /\/login\?callbackUrl=%2Fjob-it%2Ffrontend-react-comp-a%2Fjob_applications/,
    );

    expect(errors).toEqual([]);
  });

  test("Medium: trang nộp đơn hiển thị card RECENTLY_HIRED kèm ngày mở khóa và ẩn form nộp đơn", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await setupCommonCandidateRoutes(page);

    await page.route("**/job/frontend-react-comp-a", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildJobDetail({ companyApplicationLock: HIRED_LOCK })),
      });
    });

    await page.route("**/jobs/job-comp-a-2/match-preview", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ score: 85, matchedSkills: ["ReactJS"], missingSkills: [] }),
      });
    });

    await page.goto("/job-it/frontend-react-comp-a/job_applications");

    const cardBanner = page.getByTestId("company-application-lock-banner");
    await expect(cardBanner).toBeVisible();
    await expect(cardBanner).toContainText("Đã trúng tuyển gần đây tại công ty này");
    await expect(cardBanner).toContainText("Được nhận");
    await expect(cardBanner).toContainText("15/02/2027");
    await expect(
      cardBanner.getByRole("link", { name: /Xem đơn đã ứng tuyển/i }),
    ).toHaveAttribute("href", "/my-jobs/applied?applicationId=don-hired-1");
    await expect(
      cardBanner.getByRole("link", { name: /Khám phá công ty khác/i }),
    ).toHaveAttribute("href", "/jobs");
    await expect(
      page.getByRole("button", { name: /Nộp đơn ứng tuyển/i }),
    ).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("Complex: công ty B không bị ảnh hưởng; rút đơn ở công ty A giúp mở khóa ngay vị trí khác cùng công ty", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await setupCommonCandidateRoutes(page);

    let isWithdrawn = false;

    const jobCompB = buildJobDetail({
      id: "job-comp-b-1",
      title: "DevOps Engineer (Công ty B)",
      slug: "devops-comp-b",
      companyApplicationLock: null,
      company: {
        id: "comp-b",
        name: "Công ty Beta Cloud",
        logo: null,
        slug: "cong-ty-beta-cloud",
        companyModel: "Outsourcing",
        industry: "Cloud",
        size: "50-100",
        country: "Việt Nam",
        workingTime: "Thứ 2 - Thứ 6",
        otPolicy: "Không OT",
        website: null,
      },
    });

    await page.route("**/job/devops-comp-b/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.route("**/job/devops-comp-b", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(jobCompB),
      });
    });

    await page.route("**/job/frontend-react-comp-a/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.route("**/job/frontend-react-comp-a", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          buildJobDetail({
            companyApplicationLock: isWithdrawn ? null : ACTIVE_LOCK,
          }),
        ),
      });
    });

    await page.route("**/candidate/applied-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const item: AppliedJobItem = {
        applicationId: "don-a-1",
        appliedDate: "2026-12-07T08:00:00.000Z",
        applicationStatus: isWithdrawn ? "DA_RUT" : "CHO_DUYET",
        canWithdraw: !isWithdrawn,
        withdrawReason: isWithdrawn ? "Chuyển hướng ứng tuyển vị trí Frontend" : null,
        cvUrl: "https://cdn.viecngon.vn/cv/nguyen-quang-y.pdf",
        job: {
          id: "job-comp-a-1",
          title: "Backend NestJS (Công ty A)",
          slug: "backend-nestjs-comp-a",
          location: "Đà Nẵng",
          workModel: "Hybrid",
          salaryDisplay: "25 - 40 triệu",
          status: "ACTIVE",
          deadline: null,
          company: {
            name: "Công ty Công nghệ Alpha",
            logo: null,
            slug: "cong-ty-cong-nghe-alpha",
          },
        },
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([item]),
      });
    });

    await page.route("**/candidate/applications/don-a-1/withdraw", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      isWithdrawn = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          applicationId: "don-a-1",
          applicationStatus: "DA_RUT",
        }),
      });
    });

    // 1. Công ty B vẫn mở nút Ứng tuyển ngay
    await page.goto("/jobs/devops-comp-b");
    await expect(
      page.getByRole("button", { name: /Ứng tuyển ngay/i }),
    ).toBeVisible();
    await expect(
      page.getByTestId("company-application-lock-banner"),
    ).toHaveCount(0);

    // 2. Job B của Công ty A bị khóa -> bấm link tới /my-jobs/applied?applicationId=don-a-1
    await page.goto("/jobs/frontend-react-comp-a");
    const banner = page.getByTestId("company-application-lock-banner");
    await expect(banner).toBeVisible();
    await banner.getByRole("link", { name: /Xem hồ sơ đã nộp/i }).click();

    await expect(page).toHaveURL(/\/my-jobs\/applied\?applicationId=don-a-1/);
    const card = page.locator("#applied-job-don-a-1");
    await expect(card).toBeVisible();

    // 3. Rút đơn Job A
    await card.getByRole("button", { name: /Rút đơn/i }).click();
    const dialog = page.getByRole("dialog", { name: /Xác nhận rút đơn ứng tuyển/i });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Lý do rút đơn/i).fill("Chuyển hướng ứng tuyển vị trí Frontend");
    await dialog.getByRole("button", { name: /Xác nhận rút đơn/i }).click();

    await expect(card).toContainText("Đã rút đơn");

    // 4. Quay lại Job B của Công ty A -> đã mở khóa
    await page.goto("/jobs/frontend-react-comp-a");
    await expect(
      page.getByTestId("company-application-lock-banner"),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Ứng tuyển ngay/i }),
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Rejection Cooldown & Reapply: BI_LOAI khóa toàn công ty 30 ngày kèm ngày mở khóa, và tự mở nút Ứng tuyển lại sau 30 ngày", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await setupCommonCandidateRoutes(page);

    const rejectedLock: CompanyApplicationLock = {
      reason: "RECENTLY_REJECTED",
      applicationId: "don-rej-1",
      jobId: "job-comp-a-1",
      jobTitle: "Backend NestJS (Công ty A)",
      jobSlug: "backend-nestjs-comp-a",
      status: "BI_LOAI",
      eligibleAt: "2027-01-05T00:00:00.000Z",
      message:
        'Hồ sơ vị trí "Backend NestJS (Công ty A)" tại công ty này chưa phù hợp. Bạn có thể ứng tuyển vị trí khác tại công ty này từ ngày 05/01/2027.',
    };

    const jobACooldown = buildJobDetail({
      id: "job-comp-a-1",
      title: "Backend NestJS (Công ty A)",
      slug: "backend-nestjs-comp-a",
      isApplied: true,
      applicationStatus: "BI_LOAI",
      applicationId: "don-rej-1",
      canReapply: false,
      reapplyEligibleAt: "2027-01-05T00:00:00.000Z",
      companyApplicationLock: null,
    });

    const jobBLockedByReject = buildJobDetail({
      id: "job-comp-a-2",
      title: "Frontend ReactJS (Công ty A)",
      slug: "frontend-react-comp-a",
      companyApplicationLock: rejectedLock,
    });

    const jobOldReapply = buildJobDetail({
      id: "job-comp-c-1",
      title: "DevOps Engineer (Công ty C)",
      slug: "devops-comp-c",
      isApplied: false,
      applicationStatus: "BI_LOAI",
      applicationId: "don-old-1",
      canReapply: true,
      reapplyEligibleAt: null,
      companyApplicationLock: null,
    });

    await page.route("**/jobs?*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [jobBLockedByReject, jobACooldown, jobOldReapply],
          meta: { total: 3, page: 1, limit: 10, totalPages: 1 },
          total: 3,
          page: 1,
          totalPages: 1,
        }),
      });
    });

    await page.route("**/job/backend-nestjs-comp-a/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/job/backend-nestjs-comp-a", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(jobACooldown),
      });
    });

    await page.route("**/job/devops-comp-c/related", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/job/devops-comp-c", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(jobOldReapply),
      });
    });
    await page.route("**/jobs/job-comp-c-1/match-preview", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ score: 80, matchedSkills: [], missingSkills: [] }),
      });
    });
    await page.route("**/jobs/job-comp-a-1/match-preview", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ score: 80, matchedSkills: [], missingSkills: [] }),
      });
    });

    // 1. Trên /jobs: Job B bị khóa 30 ngày từ BI_LOAI của Job A, Job C đủ 30 ngày hiện Có thể ứng tuyển lại
    await page.goto("/jobs");
    const lockedCard = page.locator("article").filter({
      hasText: "Frontend ReactJS (Công ty A)",
    });
    await expect(lockedCard).toContainText("Chờ nộp lại từ 05/01/2027");
    const rejectBanner = page.getByTestId("company-application-lock-banner");
    await expect(rejectBanner).toBeVisible();
    await expect(rejectBanner).toContainText("05/01/2027");
    await expect(rejectBanner).toContainText("Chưa phù hợp");

    const reapplyCard = page.locator("article").filter({
      hasText: "DevOps Engineer (Công ty C)",
    });
    await expect(reapplyCard).toContainText("Có thể ứng tuyển lại");
    await reapplyCard.click();
    await expect(
      page.getByRole("button", { name: "Ứng tuyển lại" }),
    ).toBeVisible();

    // 2. Trên trang chi tiết & trang nộp đơn của Job A (đang trong cooldown 30 ngày) -> ẩn form, hiện ngày mở khóa
    await page.goto("/jobs/backend-nestjs-comp-a");
    const cooldownBanner = page.getByTestId("reapply-cooldown-banner");
    await expect(cooldownBanner).toBeVisible();
    await expect(cooldownBanner).toContainText("05/01/2027");

    await page.goto("/job-it/backend-nestjs-comp-a/job_applications");
    await expect(page.getByTestId("reapply-cooldown-banner")).toContainText(
      "05/01/2027",
    );
    await expect(
      page.getByRole("button", { name: /Nộp đơn ứng tuyển/i }),
    ).toHaveCount(0);

    // 3. Trên trang nộp đơn của Job C (đã qua 30 ngày) -> mở form nộp lại bình thường
    await page.goto("/job-it/devops-comp-c/job_applications");
    await expect(
      page.getByRole("button", { name: /Nộp đơn ứng tuyển/i }),
    ).toBeVisible();

    expect(errors).toEqual([]);
  });
});
