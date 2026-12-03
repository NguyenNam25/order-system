import { BasePage } from "./basePage";

type Delivery = { receiverName: string; phone: string; address: string };

export class CheckoutPage extends BasePage {
  get receiverInput() { return this.page.getByLabel("Tên người nhận", { exact: true }); }
  get phoneInput() { return this.page.getByLabel("Số điện thoại", { exact: true }); }
  get addressInput() { return this.page.getByLabel("Địa chỉ nhận hàng", { exact: true }); }
  get submitButton() { return this.page.getByRole("button", { name: "Xác nhận đặt hàng", exact: true }); }
  get successHeading() { return this.page.getByRole("heading", { name: "Cảm ơn bạn đã mua hàng!" }); }
  async goto(itemIds: number[] = []) {
    await this.open(`/cart/payment-info${itemIds.length ? `?items=${itemIds.join(",")}` : ""}`);
  }
  async fillShipping(delivery: Delivery) {
    await this.receiverInput.fill(delivery.receiverName);
    await this.phoneInput.fill(delivery.phone);
    await this.addressInput.fill(delivery.address);
  }
  async placeOrder() {
    const response = this.page.waitForResponse((response) => response.url().endsWith("/api/orders") && response.request().method() === "POST");
    await this.submitButton.click();
    return response;
  }
}
