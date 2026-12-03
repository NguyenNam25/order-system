import { BasePage } from "./basePage";

export class OrdersPage extends BasePage {
  get heading() { return this.page.getByRole("heading", { name: "Đơn hàng của tôi" }); }
  get shippingTab() { return this.page.getByRole("tab", { name: /Đang giao/ }); }
  get completedTab() { return this.page.getByRole("tab", { name: /Đã giao/ }); }
  get cancelButton() { return this.page.getByRole("button", { name: "Hủy đơn hàng", exact: true }); }
  get cancelReasonInput() { return this.page.getByLabel("Lý do hủy đơn hàng", { exact: false }); }
  get confirmCancelButton() { return this.page.getByRole("button", { name: "Xác nhận hủy", exact: true }); }
  get receiveButton() { return this.page.getByRole("button", { name: "Xác nhận đã nhận hàng", exact: true }); }
  get returnButton() { return this.page.getByRole("button", { name: "Yêu cầu hoàn hàng", exact: true }); }
  get returnReasonInput() { return this.page.getByLabel("Lý do hoàn hàng", { exact: false }); }
  get submitReturnButton() { return this.page.getByRole("button", { name: "Gửi yêu cầu", exact: true }); }
  get returnReasonError() { return this.page.getByText("Vui lòng nhập lý do hoàn hàng", { exact: true }); }
  orderCode(code: string) { return this.page.getByText(code, { exact: true }); }
  orderCard(code: string) { return this.page.getByRole("button").filter({ hasText: code }); }
  async goto() { await this.open("/orders"); }
  async openOrder(code: string, keyboard = false) {
    const card = this.orderCard(code);
    if (keyboard) { await card.focus(); await card.press("Enter"); }
    else await card.click();
  }
  async cancelOrder(reason: string) {
    await this.cancelButton.click();
    await this.cancelReasonInput.fill(reason);
    await this.confirmCancelButton.click();
  }
}
