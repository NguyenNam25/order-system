import { BasePage } from "./basePage";

export class Navigation extends BasePage {
  get loginLink() { return this.page.getByRole("link", { name: "Đăng nhập", exact: true }); }
  get catalogLink() { return this.page.locator('a[href="/products"]').first(); }
  async logout(fullname: string) {
    await this.page.getByRole("button", { name: fullname, exact: true }).click();
    await this.page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  }
}
