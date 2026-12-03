import { BaseAdminPage } from "./baseAdminPage";

type ProductInput = { name: string; categoryName: string; price: number; quantity: number; description: string };

export class AdminProductsPage extends BaseAdminPage {
  get addButton() { return this.page.getByRole("button", { name: /Thêm sản phẩm/ }); }
  get nameInput() { return this.dialog.getByLabel("Tên sản phẩm", { exact: true }); }
  get priceInput() { return this.dialog.getByLabel("Giá sản phẩm (VNĐ)", { exact: true }); }
  get categorySelect() { return this.dialog.getByRole("combobox"); }
  get quantityInput() { return this.dialog.getByLabel("Số lượng tồn kho", { exact: true }); }
  get descriptionInput() { return this.dialog.getByLabel("Mô tả sản phẩm", { exact: true }); }
  get submitButton() { return this.dialog.getByRole("button", { name: "Thêm sản phẩm", exact: true }); }
  get searchInput() { return this.page.getByPlaceholder("Tìm theo tên sản phẩm..."); }
  async goto() { await this.open("/admin/products"); }
  async createProduct(product: ProductInput) {
    await this.addButton.click();
    await this.nameInput.fill(product.name);
    await this.priceInput.fill(String(product.price));
    await this.categorySelect.click();
    await this.page.getByRole("option", { name: product.categoryName, exact: true }).click();
    await this.quantityInput.fill(String(product.quantity));
    await this.descriptionInput.fill(product.description);
    await this.submitButton.click();
  }
}
