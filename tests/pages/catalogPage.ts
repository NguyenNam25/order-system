import { BasePage } from "./basePage";

export class CatalogPage extends BasePage {
  get emptyHeading() { return this.page.getByRole("heading", { name: "Chưa có sản phẩm" }); }
  async goto() { await this.open("/products"); }
  async openProduct(id: number) { await this.page.locator(`a[href="/products/${id}"]`).first().click(); }
  async mockEmptyCatalog() { await this.page.route("**/api/products", (route) => route.fulfill({ json: [] })); }
}
