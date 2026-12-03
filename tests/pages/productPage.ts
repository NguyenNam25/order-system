import { BasePage } from "./basePage";

export class ProductPage extends BasePage {
  get heading() { return this.page.getByRole("heading", { level: 1 }); }
  get decreaseButton() { return this.page.getByRole("button", { name: "Giảm số lượng" }); }
  get increaseButton() { return this.page.getByRole("button", { name: "Tăng số lượng" }); }
  get addButton() { return this.page.getByRole("button", { name: "Thêm vào giỏ hàng", exact: true }); }
  get buyButton() { return this.page.getByRole("button", { name: "Mua ngay", exact: true }); }
  get contactButton() { return this.page.getByRole("button", { name: "Liên hệ tư vấn" }); }
  get errorHeading() { return this.page.getByRole("heading", { name: "Không thể tải thông tin sản phẩm" }); }
  get retryButton() { return this.page.getByRole("button", { name: "Thử lại" }); }
  description(text: string) { return this.page.getByText(text, { exact: true }); }
  async goto(id: number) { await this.open(`/products/${id}`); }
  async addToCart() {
    const response = this.page.waitForResponse((response) => response.url().endsWith("/api/cart") && response.request().method() === "POST");
    await this.addButton.click();
    return response;
  }
}
