import { BasePage } from "./basePage";

type Registration = { fullname: string; email: string; phone: string; password: string };

export class RegisterPage extends BasePage {
  get fullnameInput() { return this.page.getByLabel("Họ và tên", { exact: true }); }
  get phoneInput() { return this.page.getByLabel("Số điện thoại", { exact: true }); }
  get emailInput() { return this.page.getByLabel("Email", { exact: true }); }
  get passwordInput() { return this.page.getByLabel("Mật khẩu", { exact: true }); }
  get submitButton() { return this.page.getByRole("button", { name: "Tạo tài khoản", exact: true }); }
  async goto() { await this.open("/register"); }
  async register(account: Registration) {
    await this.fullnameInput.fill(account.fullname);
    await this.phoneInput.fill(account.phone);
    await this.emailInput.fill(account.email);
    await this.passwordInput.fill(account.password);
    await this.submitButton.click();
  }
}
