import { expect, test, type Route } from "@playwright/test";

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

const MOCK_JOB_1 = {
  id: "job-1",
  slug: "senior-nextjs-developer",
  title: "Senior Next.js Developer",
  salaryDisplay: "35 - 50 triệu",
  location: "TP.HCM",
  workModel: "Hybrid",
  level: "Senior",
  experience: 3,
  postedAt: new Date("2026-12-04T09:00:00.000Z").toISOString(),
  skills: ["Next.js", "ReactJS", "TypeScript"],
  description: "<p>Phát triển hệ thống web hiệu năng cao.</p>",
  requirements: "<p>3 năm kinh nghiệm React/Next.js.</p>",
  benefits: "<p>Bảo hiểm cao cấp, thưởng tháng 13.</p>",
  promotionBadge: "DIAMOND",
  priorityLevel: 4,
  company: {
    id: "ct-1",
    name: "KMS Technology",
    slug: "kms-technology",
    logo: null,
    companyModel: "Outsource",
    size: "1000+ nhân viên",
    address: "Quận Tân Bình, TP.HCM",
  },
};

const MOCK_JOB_2 = {
  id: "job-2",
  slug: "backend-nestjs-engineer",
  title: "Backend NestJS Engineer",
  salaryDisplay: "25 - 40 triệu",
  location: "Hà Nội",
  workModel: "Tại văn phòng",
  level: "Middle",
  experience: 2,
  postedAt: new Date("2026-12-03T09:00:00.000Z").toISOString(),
  skills: ["NestJS", "Node.js", "PostgreSQL"],
  description: "<p>Xây dựng hệ thống API microservices.</p>",
  requirements: "<p>2 năm kinh nghiệm Node.js/NestJS.</p>",
  benefits: "<p>Lương tháng 13.</p>",
  promotionBadge: null,
  priorityLevel: 1,
  company: {
    id: "ct-2",
    name: "Momo Tech",
    slug: "momo-tech",
    logo: null,
    companyModel: "Product",
    size: "500+ nhân viên",
    address: "Quận 7, TP.HCM",
  },
};

test.describe("Luồng A: Public Portal Discovery, Companies Directory & SEO", () => {
  test("Simple: Trang chủ khách vãng lai hiển thị Việc làm IT nổi bật & Mobile Drawer hoạt động", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/auth/me", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 401, contentType: "application/json", body: "{}" });
    });

    await page.route("**/company/top", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await page.route("**/jobs*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const extraJobs = Array.from({ length: 8 }, (_, idx) => ({
        ...MOCK_JOB_2,
        id: `job-extra-${idx + 3}`,
        slug: `featured-job-${idx + 3}`,
        title: `Featured Job #${idx + 3}`,
      }));
      const tenJobs = [MOCK_JOB_1, MOCK_JOB_2, ...extraJobs];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: tenJobs,
          meta: { total: 10, page: 1, limit: 12, totalPages: 1 },
        }),
      });
    });

    await page.goto("/");

    const featuredSection = page.locator("#featured-jobs");
    await expect(
      featuredSection.getByRole("heading", { name: "Việc làm IT nổi bật" }),
    ).toBeVisible();
    await expect(
      featuredSection.locator('.grid a[href^="/jobs/"]'),
    ).toHaveCount(8);
    await expect(featuredSection.getByText("Senior Next.js Developer")).toBeVisible();
    await expect(featuredSection.getByText("Backend NestJS Engineer")).toBeVisible();
    await expect(
      featuredSection.locator('.grid a[href^="/jobs/"]').getByText("Ứng tuyển"),
    ).toHaveCount(0);

    await featuredSection
      .getByRole("button", { name: "Xem thêm 2 công việc khác" })
      .click();
    await expect(
      featuredSection.locator('.grid a[href^="/jobs/"]'),
    ).toHaveCount(10);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Mở menu" }).click();

    const drawer = page.getByRole("navigation", {
      name: "Menu điều hướng di động",
    });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Việc làm IT" })).toHaveAttribute(
      "href",
      "/jobs",
    );
    await expect(drawer.getByRole("link", { name: "Công ty IT" })).toHaveAttribute(
      "href",
      "/companies",
    );
    await expect(drawer.getByRole("link", { name: "Bảng giá" })).toHaveAttribute(
      "href",
      "/employer#packages",
    );

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("Medium: /companies lọc dữ liệu trung thực, /employer#packages 4 gói bằng nhau, và Modal đọc bài viết công ty", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/company/directory*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const url = new URL(route.request().url());
      const model = url.searchParams.get("moHinhCongTy");
      const activeOnly = url.searchParams.get("hasActiveJobs");

      const allItems = [
        {
          maCongTy: "ct-1",
          tenCongTy: "KMS Technology",
          slug: "kms-technology",
          logoUrl: null,
          thanhPho: "TP.HCM",
          moHinhCongTy: "Outsource",
          quyMo: "1000+",
          chuyenMon: "Java, React",
          linhVuc: "Software",
          jobCount: 3,
          rating: 4.6,
          reviewCount: 2,
          verified: true,
        },
        {
          maCongTy: "ct-2",
          tenCongTy: "Startup Trung Thực",
          slug: "startup-trung-thuc",
          logoUrl: null,
          thanhPho: "TP.HCM",
          moHinhCongTy: "Product",
          quyMo: "10-50",
          chuyenMon: "TypeScript",
          linhVuc: "SaaS",
          jobCount: 0,
          rating: null,
          reviewCount: 0,
          verified: false,
        },
      ];

      const filtered = allItems.filter((item) => {
        if (model && item.moHinhCongTy !== model) return false;
        if (activeOnly === "true" && item.jobCount === 0) return false;
        return true;
      });

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: filtered,
          meta: { total: filtered.length, page: 1, limit: 12, totalPages: 1 },
        }),
      });
    });

    await page.goto("/companies");
    await expect(
      page.getByRole("heading", { name: "Khám phá Công ty IT hàng đầu" }),
    ).toBeVisible();
    await expect(page.getByText("4.6 (2 đánh giá)")).toBeVisible();
    await expect(page.getByText("Chưa có đánh giá")).toBeVisible();
    await expect(page.getByText("Chưa mở tuyển")).toBeVisible();

    await page
      .getByLabel("Lọc theo mô hình công ty")
      .selectOption("Outsource");
    await expect(page).toHaveURL(/moHinhCongTy=Outsource/);
    await page.getByLabel("Chỉ công ty đang tuyển").check();
    await expect(page).toHaveURL(/hasActiveJobs=true/);
    await expect(page.getByText("KMS Technology")).toBeVisible();
    await expect(page.getByText("Startup Trung Thực")).toHaveCount(0);

    await page.route("**/company/employer-landing", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          stats: { candidatesCount: 500, companiesCount: 50, activeJobsCount: 120 },
          partners: [],
          packages: [
            {
              maGoi: "pkg-1",
              tieuDe: "Gói Cơ Bản",
              gia: 500000,
              thoiGianHieuLuc: 14,
              soLuotDangTin: 1,
              capDoUuTien: 1,
              loaiHuyHieu: "BASIC",
              moTaNgan: "Phù hợp nhu cầu tuyển dụng nhanh cho 1 vị trí IT cụ thể.",
              quyenLois: ["1 tin tuyển dụng hiển thị trên sàn", "Thời gian hiển thị tin 14 ngày"],
            },
            {
              maGoi: "pkg-2",
              tieuDe: "Gói Tiêu Chuẩn",
              gia: 1800000,
              thoiGianHieuLuc: 30,
              soLuotDangTin: 3,
              capDoUuTien: 2,
              loaiHuyHieu: "HOT",
              moTaNgan: "Tối ưu chi phí tuyển dụng đa vị trí với huy hiệu nổi bật.",
              quyenLois: ["3 tin tuyển dụng hiển thị trên sàn", "Huy hiệu HOT JOB"],
            },
            {
              maGoi: "pkg-3",
              tieuDe: "Gói VIP Đẩy Tin",
              gia: 3500000,
              thoiGianHieuLuc: 45,
              soLuotDangTin: 5,
              capDoUuTien: 3,
              loaiHuyHieu: "SUPER_HOT",
              moTaNgan: "Thu hút ứng viên chất lượng cao nhờ AI Match & Auto Refresh.",
              quyenLois: [
                "5 tin tuyển dụng hiển thị trên sàn",
                "Huy hiệu SUPER HOT",
                "Tự động làm mới (Auto Refresh) mỗi thứ Hai",
              ],
            },
            {
              maGoi: "pkg-4",
              tieuDe: "Gói Diamond / Doanh nghiệp",
              gia: 8000000,
              thoiGianHieuLuc: 60,
              soLuotDangTin: 10,
              capDoUuTien: 4,
              loaiHuyHieu: "DIAMOND",
              moTaNgan: "Giải pháp thương hiệu tuyển dụng toàn diện cấp doanh nghiệp.",
              quyenLois: [
                "10 tin tuyển dụng hiển thị trên sàn",
                "Banner Nhà Tuyển Dụng Nổi Bật trang chủ",
                "Không giới hạn tài khoản HR phụ trong công ty",
              ],
            },
          ],
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/employer#packages");
    const packagesSection = page.locator("#packages");
    await expect(packagesSection.getByText("Gói Cơ Bản", { exact: true }).first()).toBeVisible();
    await expect(packagesSection.getByText("Phổ biến nhất", { exact: true })).toBeVisible();
    await expect(packagesSection.getByText("VIP Đẩy Tin", { exact: true })).toBeVisible();
    await expect(packagesSection.getByText("Doanh nghiệp", { exact: true })).toBeVisible();

    const packageTitles = packagesSection.locator(".grid h3");
    await expect(packageTitles).toHaveCount(4);

    await expect(async () => {
      const titleBoxes = await packageTitles.evaluateAll((els) =>
        els.map((el) => Math.round(el.getBoundingClientRect().y)),
      );
      expect(Math.max(...titleBoxes) - Math.min(...titleBoxes)).toBeLessThanOrEqual(2);

      const cardBoxes = await packagesSection
        .locator(".grid > div > div")
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
      expect(Math.max(...cardBoxes) - Math.min(...cardBoxes)).toBeLessThanOrEqual(2);
    }).toPass({ timeout: 4000 });

    await page.route("**/company/viecngon-corp", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "ct-viecngon",
          name: "ViecNgon Corp",
          logo: null,
          location: "TP.HCM",
          citiesDisplay: "TP.HCM",
          website: "https://viecngo.id.vn",
          slug: "viecngon-corp",
          description: "<p>Công ty sản phẩm công nghệ.</p>",
          benefits: null,
          skills: ["Next.js"],
          aboutMe: null,
          country: "Việt Nam",
          city: "TP.HCM",
          companyModel: "Product",
          industry: "Software",
          size: "50 - 150 nhân viên",
          workingTime: "Thứ 2 - Thứ 6",
          otPolicy: "Không OT",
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
          totalPosts: 1,
          posts: [
            {
              id: "post-1",
              title: "Kiến trúc Microservices tại ViecNgon",
              coverUrl: null,
              content:
                "Đây là nội dung đầy đủ của bài viết chia sẻ kiến trúc hệ thống thực tế.",
              publishedAt: "2026-12-01T00:00:00.000Z",
            },
          ],
          followerCount: 10,
        }),
      });
    });
    await page.route("**/reviews/company/ct-viecngon", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          reviews: [],
          summary: { averageRating: 0, recommendPercent: 0, totalReviews: 0 },
        }),
      });
    });

    await page.goto("/company/viecngon-corp");
    await page.getByRole("button", { name: /Bài viết/i }).click();
    await page
      .getByRole("button", { name: /Kiến trúc Microservices tại ViecNgon/i })
      .click();

    const postModal = page.getByRole("dialog", {
      name: "Kiến trúc Microservices tại ViecNgon",
    });
    await expect(postModal).toBeVisible();
    await expect(
      postModal.getByText(
        "Đây là nội dung đầy đủ của bài viết chia sẻ kiến trúc hệ thống thực tế.",
      ),
    ).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(postModal).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("Complex: /jobs bộ lọc nâng cao, bấm tag kỹ năng & redirect 301 từ /job-it", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const capturedQueries: string[] = [];
    await page.route("**/jobs*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const url = new URL(route.request().url());
      capturedQueries.push(url.searchParams.toString());

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [MOCK_JOB_1],
          meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
        }),
      });
    });

    await page.goto("/jobs");
    await expect(
      page.locator("article").getByText("Senior Next.js Developer"),
    ).toBeVisible();

    await page.getByRole("button", { name: /Bộ lọc/i }).click();
    const filterModal = page.getByRole("dialog");
    await expect(filterModal).toBeVisible();

    await filterModal.getByRole("button", { name: /^Product$/i }).click();
    await filterModal.getByRole("button", { name: /7 ngày qua/i }).click();
    await filterModal.getByRole("button", { name: /^TypeScript$/i }).click();
    await filterModal.getByRole("button", { name: "Áp dụng" }).click();

    await expect(page).toHaveURL(/moHinhCongTy=Product/);
    await expect(page).toHaveURL(/postedWithin=7d/);
    await expect(page).toHaveURL(/skills=TypeScript/);
    expect(
      capturedQueries.some(
        (qs) =>
          qs.includes("moHinhCongTy=Product") &&
          qs.includes("postedWithin=7d") &&
          qs.includes("skills=TypeScript"),
      ),
    ).toBeTruthy();

    await page
      .locator("article")
      .first()
      .getByRole("button", { name: "ReactJS" })
      .click();
    await expect(page).toHaveURL(/\/jobs\?skills=ReactJS/);

    await page.goto("/job-it?keyword=React");
    await expect(page).toHaveURL(/\/jobs\?keyword=React/);

    await page.route("**/jobs/by-slug/*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_JOB_1),
      });
    });

    await page.goto("/job-it/senior-nextjs-developer");
    await expect(page).toHaveURL(/\/jobs\/senior-nextjs-developer/);
    expect(errors).toEqual([]);
  });
});
