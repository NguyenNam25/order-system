import { test, expect } from "@/tests/fixtures/test";
import { uiLoginCases } from "@/tests/test-data/ui-login.cases";

test.describe("Login Function Test", () => {
  test.beforeEach("Mở trang đăng nhập trước mỗi ca", async ({ loginPage }) => {
    await test.step("Mở trang đăng nhập", () => loginPage.goto());
  });

  for (const [index, data] of uiLoginCases.entries()) {
    test(`Login Test ${index + 1} - ${data.email}`, async ({ loginPage, page }) => {
      test.skip(data.run !== "yes", "Run flag is not yes");
      await test.step("Điền thông tin và gửi form đăng nhập", async () => {
        await loginPage.login(data.email, data.password);
      });
      await test.step("Kiểm tra kết quả đăng nhập theo tình huống", async () => {
        if (data.expected === "success") {
          await expect(page).toHaveURL(data.role === "ADMIN" ? "/admin" : "/");
          const session = await page.request.get("/api/me");
          expect(session.status()).toBe(200);
          expect(await session.json()).toMatchObject({
            user: { email: data.email.trim(), role: data.role },
          });
          return;
        }

        if (data.expected === "invalid-email") {
          await expect.poll(() => loginPage.emailHasTypeMismatch()).toBe(true);
        } else if (data.email.trim() && data.password) {
          await expect(loginPage.errorToastMessage).toBeVisible();
        } else {
          if (!data.email.trim()) await expect(loginPage.requiredEmailMessage).toBeVisible();
          if (!data.password) await expect(loginPage.requiredPasswordMessage).toBeVisible();
        }
        await expect(page).toHaveURL("/login");
      });
    });
  }
});
