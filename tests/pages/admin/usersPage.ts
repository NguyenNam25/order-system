import { BaseAdminPage } from "./baseAdminPage";

type CustomerInput = { fullname: string; phone: string; email: string; password: string };

export class AdminUsersPage extends BaseAdminPage {
  get addButton() { return this.page.getByRole("button", { name: /Thêm người dùng/ }); }
  get fullnameInput() { return this.dialog.getByLabel("Họ và tên", { exact: true }); }
  get phoneInput() { return this.dialog.getByLabel("Số điện thoại", { exact: true }); }
  get emailInput() { return this.dialog.getByLabel("Email", { exact: true }); }
  get passwordInput() { return this.dialog.getByLabel("Mật khẩu", { exact: true }); }
  get submitButton() { return this.dialog.getByRole("button", { name: "Tạo người dùng", exact: true }); }
  get updateButton() { return this.dialog.getByRole("button", { name: "Lưu thay đổi", exact: true }); }
  get searchInput() { return this.page.getByPlaceholder("Tìm theo họ và tên..."); }
  async goto() { await this.open("/admin/users"); }
  async createCustomer(customer: CustomerInput) {
    await this.addButton.click();
    await this.fullnameInput.fill(customer.fullname);
    await this.phoneInput.fill(customer.phone);
    await this.emailInput.fill(customer.email);
    await this.passwordInput.fill(customer.password);
    await this.submitButton.click();
  }
  async renameCustomer(fullname: string) { await this.fullnameInput.fill(fullname); await this.updateButton.click(); }
}
