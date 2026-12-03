import { BasePage } from "./basePage";

export class CartPage extends BasePage {
  get emptyHeading() { return this.page.getByRole("heading", { name: "Giỏ hàng đang trống" }); }
  get exploreButton() { return this.page.getByRole("button", { name: "Khám phá sản phẩm" }); }
  get checkoutButton() { return this.page.getByRole("button", { name: "TIẾN HÀNH THANH TOÁN" }); }
  get selectAllCheckbox() { return this.page.getByRole("checkbox").first(); }
  get increaseButton() { return this.page.getByRole("button", { name: "Tăng số lượng" }); }
  get decreaseButton() { return this.page.getByRole("button", { name: "Giảm số lượng" }); }
  get removeButton() { return this.page.getByRole("button", { name: "Xóa sản phẩm" }); }
  get clearButton() { return this.page.getByRole("button", { name: "Xóa tất cả", exact: true }); }
  productHeading(name: string) { return this.page.getByRole("heading", { name, exact: true }); }
  async goto() { await this.open("/cart"); }
}
