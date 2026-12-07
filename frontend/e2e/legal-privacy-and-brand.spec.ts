import { expect, test, type Route } from "@playwright/test";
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

test.describe("Pháp lý Việt Nam (NĐ 13/2023) & Bộ nhận diện", () => {
  test("Simple: /terms & /privacy hiển thị nội dung NĐ 13/2023, Google Gemini/Cloudinary & Footer dùng support@viecngo.id.vn", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/privacy");
    await expect(
      page.getByRole("heading", {
        name: /Chính sách bảo mật & Dữ liệu cá nhân ViecNgon/i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/Nghị định 13\/2023\/NĐ-CP/i).first()).toBeVisible();
    await expect(page.getByText(/Google Gemini API/i).first()).toBeVisible();
    await expect(page.getByText(/Cloudinary/i).first()).toBeVisible();

    const footer = page.locator("footer");
    await expect(footer.getByText("support@viecngo.id.vn")).toBeVisible();
    await expect(footer.getByText(/1900 6868/)).toBeVisible();
    await expect(footer.getByText("support@viecngon.vn")).toHaveCount(0);
    await expect(footer.getByText("love@viecngon.vn")).toHaveCount(0);

    await footer.getByRole("link", { name: "Điều khoản sử dụng" }).click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect(
      page.getByRole("heading", { name: /Điều khoản sử dụng ViecNgon/i }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Medium: /register chặn khi chưa tick đồng ý Chính sách bảo mật và gửi acceptedPrivacyPolicy: true khi đăng ký", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    let registerBody: Record<string, unknown> | null = null;
    await page.route("**/auth/register/candidate", async (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      registerBody = route.request().postDataJSON() as Record<string, unknown>;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          requiresEmailVerification: true,
          email: "uv.legal@gmail.com",
          cooldownSeconds: 60,
          message: "Đăng ký thành công",
        }),
      });
    });

    await page.goto("/register");
    await page.locator("#name").fill("Nguyễn Pháp Lý");
    await page.locator("#email").fill("uv.legal@gmail.com");
    await page.locator("#password").fill("StrongPass1!");
    await page.getByRole("button", { name: "Đăng ký bằng email" }).click();

    await expect(
      page.getByText(
        "Bạn cần đồng ý với Điều khoản dịch vụ và Chính sách bảo mật để tiếp tục.",
      ),
    ).toBeVisible();
    expect(registerBody).toBeNull();

    await expect(
      page.getByRole("link", { name: "Chính sách bảo mật dữ liệu cá nhân" }),
    ).toHaveAttribute("href", "/privacy");

    await page.locator("#emailTerms").check();
    await page.getByRole("button", { name: "Đăng ký bằng email" }).click();

    await expect.poll(() => registerBody).toMatchObject({
      email: "uv.legal@gmail.com",
      acceptedPrivacyPolicy: true,
    });
    expect(errors).toEqual([]);
  });

  test("Complex: AI Consent modal tại /cv-profile & tự xóa tài khoản ứng viên tại /settings", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await mockAuthSession(page, MOCK_CANDIDATE_USER);

    const profileWithoutAiConsent = createMockCandidateProfile({
      aiDataConsentAt: null,
    });

    await page.route("**/candidate/profile", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(profileWithoutAiConsent),
      });
    });
    await page.route("**/candidate/applied-jobs", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.route("**/notifications*", (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      const url = route.request().url();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          url.includes("unread-count")
            ? { count: 0 }
            : { data: [], total: 0, allCount: 0, unreadCount: 0, readCount: 0, page: 1, limit: 50, totalPages: 1 },
        ),
      });
    });

    await page.goto("/cv-profile");
    await page.getByRole("button", { name: "Điền hồ sơ tự động" }).click();
    await expect(
      page.getByText(/Đồng ý xử lý dữ liệu CV bằng AI/i),
    ).toBeVisible();
    await expect(page.locator("#ai-data-consent")).not.toBeChecked();
    await page.locator("#ai-data-consent").check();
    await expect(page.locator("#ai-data-consent")).toBeChecked();
    await page.getByRole("button", { name: "Đóng" }).click();

    let deleteBody: Record<string, unknown> | null = null;
    await page.route("**/candidate/account", async (route) => {
      if (isFrontendNextRequest(route)) return route.continue();
      if (route.request().method() === "DELETE") {
        deleteBody = route.request().postDataJSON() as Record<string, unknown>;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message:
              "Tài khoản và toàn bộ dữ liệu cá nhân của bạn đã được xóa thành công.",
            deletedAt: new Date().toISOString(),
          }),
        });
      }
      return route.fallback();
    });

    await page.goto("/settings");
    await page.getByRole("button", { name: "Yêu cầu xóa tài khoản" }).click();
    await page.locator("#delete-account-password").fill("MySecret1!");
    await page.locator("#delete-account-reason").fill("Đã có việc mới");
    await page.getByRole("button", { name: "Xóa vĩnh viễn tài khoản" }).click();

    await expect.poll(() => deleteBody).toEqual({
      password: "MySecret1!",
      reason: "Đã có việc mới",
    });
    expect(errors).toEqual([]);
  });
});
