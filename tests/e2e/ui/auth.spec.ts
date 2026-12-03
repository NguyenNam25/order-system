import { test, expect } from "@/tests/fixtures/test";
import { TEST_PASSWORD, registrationProfile, invalidRegistrationProfile, customerProfile } from "@/tests/test-data/common";
import { protectedPageRoutes, unsafeRedirects } from "@/tests/test-data/ui.cases";
test.describe("Account UI", () => {
  test("Register a new customer and log in through the UI", async ({ page, data, registerPage, loginPage }) => {
    const email = data.email();
    await test.step("Mở trang đăng ký", async () => {
      await registerPage.goto();
    });
    await test.step("Điền thông tin và gửi form đăng ký", async () => {
      await registerPage.register({ ...registrationProfile, email });
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/login");
    });
    await test.step("Điền thông tin và gửi form đăng nhập", async () => {
      await loginPage.login(email, TEST_PASSWORD);
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/");
    });
    await test.step("Gửi GET /api/me và kiểm tra phản hồi", async () => {
      expect((await page.request.get("/api/me")).status()).toBe(200);
    });
  });
  test("Registration shows field validation and does not create an invalid user", async ({ page, data, registerPage }) => {
    const email = data.email();
    await test.step("Mở trang đăng ký", async () => {
      await registerPage.goto();
    });
    await test.step("Điền thông tin và gửi form đăng ký", async () => {
      await registerPage.register({ ...invalidRegistrationProfile, email });
    });
    for (const input of [registerPage.fullnameInput, registerPage.phoneInput, registerPage.passwordInput]) {
      await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
        await expect(input).toHaveAttribute("aria-invalid", "true");
      });
    }
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.user.findUnique({ where: { email } })).toBeNull();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/register");
    });
  });
  test("Registration displays the duplicate-email error", async ({ registerPage, user }) => {
    await test.step("Mở trang đăng ký", async () => {
      await registerPage.goto();
    });
    await test.step("Điền thông tin và gửi form đăng ký", async () => {
      await registerPage.register({ ...customerProfile, email: user.email, phone: user.phone, password: TEST_PASSWORD });
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(registerPage.errorToast).toContainText("Email đã được sử dụng");
    });
  });
  test("Login password visibility can be toggled", async ({ loginPage }) => {
    await test.step("Mở trang đăng nhập", async () => {
      await loginPage.goto();
    });
    await test.step("Nhập mật khẩu kiểm thử", async () => {
      await loginPage.passwordInput.fill(TEST_PASSWORD);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
    });
    await test.step("Hiện mật khẩu", async () => {
      await loginPage.showPasswordButton.click();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(loginPage.passwordInput).toHaveAttribute("type", "text");
      await expect(loginPage.passwordInput).toHaveValue(TEST_PASSWORD);
    });
    await test.step("Ẩn mật khẩu", async () => {
      await loginPage.hidePasswordButton.click();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
    });
  });
  for (const route of protectedPageRoutes) {
    test("Guest is redirected to login from " + route, async ({ page }) => {
      await test.step(`Mở trang ${route}`, async () => {
        await page.goto(route);
      });
      await test.step("Kiểm tra trang đích sau thao tác", async () => {
        await expect(page).toHaveURL("/login?redirect=" + encodeURIComponent(route));
      });
    });
  }
  test("Login returns the customer to the requested internal page", async ({ page, user, loginPage, ordersPage }) => {
    await test.step("Mở trang đăng nhập", async () => {
      await loginPage.goto("/orders");
    });
    await test.step("Điền thông tin và gửi form đăng nhập", async () => {
      await loginPage.login(user.email, user.plainPassword);
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/orders");
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(ordersPage.heading).toBeVisible();
    });
  });
  for (const redirect of unsafeRedirects) {
    test("Login ignores unsafe redirect " + redirect, async ({ page, user, loginPage }) => {
      await test.step("Mở trang đăng nhập", async () => {
        await loginPage.goto(redirect);
      });
      await test.step("Điền thông tin và gửi form đăng nhập", async () => {
        await loginPage.login(user.email, user.plainPassword);
      });
      await test.step("Kiểm tra trang đích sau thao tác", async () => {
        await expect(page).toHaveURL("/");
      });
    });
  }
  test("Customer cannot open admin pages", async ({ page, user, signIn, adminProductsPage }) => {
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await signIn(user);
    });
    await test.step("Mở trang quản lý sản phẩm", async () => {
      await adminProductsPage.goto();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/");
    });
  });
  test("Session survives reload and logout prevents reopening protected pages", async ({ page, user, signIn, ordersPage, navigation }) => {
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await signIn(user);
    });
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(ordersPage.heading).toBeVisible();
    });
    await test.step("Tải lại trang và khôi phục phiên", async () => {
      await page.reload();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(ordersPage.heading).toBeVisible();
    });
    await test.step("Đăng xuất tài khoản", async () => {
      await navigation.logout(user.fullname);
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
    });
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/login?redirect=%2Forders");
    });
  });
});
