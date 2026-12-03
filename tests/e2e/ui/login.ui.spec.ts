import { test, expect } from "@/tests/fixtures/test";

test.describe("Login UI Test", () => {
  test.beforeEach("Mở trang đăng nhập trước mỗi ca", async ({ loginPage }) => {
    await test.step("Mở trang đăng nhập", () => loginPage.goto());
  });

  test("Should display login form", async ({ loginPage }) => {
    await test.step("Kiểm tra các trường và nút đăng nhập", async () => {
      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.loginButton).toBeVisible();
    });
  });
});
