import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./basePage";

export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly requiredEmailMessage: Locator;
  readonly requiredPasswordMessage: Locator;
  readonly errorToastMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByLabel("Email", { exact: true });
    this.passwordInput = page.getByLabel("Mật khẩu", { exact: true });
    this.loginButton = page.getByRole("button", { name: /login|đăng nhập/i });
    this.requiredEmailMessage = page.getByText("Vui lòng nhập email", { exact: true });
    this.requiredPasswordMessage = page.getByText("Vui lòng nhập mật khẩu", { exact: true });
    this.errorToastMessage = this.errorToast.filter({
      hasText: "Đăng nhập thất bại. Vui lòng thử lại.",
    });
  }

  async goto(redirect?: string) {
    await this.page.goto(redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login");
  }

  get showPasswordButton() { return this.page.getByRole("button", { name: "Hiện mật khẩu", exact: true }); }
  get hidePasswordButton() { return this.page.getByRole("button", { name: "Ẩn mật khẩu", exact: true }); }
  emailHasTypeMismatch() {
    return this.emailInput.evaluate((input: HTMLInputElement) => input.validity.typeMismatch);
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
