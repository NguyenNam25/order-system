import { BaseAdminPage } from "./baseAdminPage";

export class AdminCategoriesPage extends BaseAdminPage {
  get addButton() { return this.page.getByRole("button", { name: "Thêm danh mục", exact: true }); }
  get nameInput() { return this.dialog.getByLabel("Tên danh mục", { exact: true }); }
  get saveButton() { return this.dialog.getByRole("button", { name: "Lưu danh mục" }); }
  get updateButton() { return this.dialog.getByRole("button", { name: "Lưu thay đổi" }); }
  get searchInput() { return this.page.getByPlaceholder("Tìm theo tên danh mục..."); }
  get confirmDeleteButton() { return this.page.getByRole("alertdialog").getByRole("button", { name: "Xóa danh mục", exact: true }); }
  async goto() { await this.open("/admin/categories"); }
  async saveCategory(name: string) { await this.nameInput.fill(name); await this.saveButton.click(); }
  async renameCategory(name: string) { await this.nameInput.fill(name); await this.updateButton.click(); }
}
