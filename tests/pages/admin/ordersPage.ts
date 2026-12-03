import { BaseAdminPage } from "./baseAdminPage";

export class AdminOrdersPage extends BaseAdminPage {
  get searchInput() { return this.page.getByPlaceholder("Tìm theo tên người đặt..."); }
  get confirmButton() { return this.page.getByRole("button", { name: "Xác nhận đơn hàng", exact: true }); }
  get shippingButton() { return this.page.getByRole("button", { name: "Xác nhận đang giao hàng", exact: true }); }
  missingImage(code: string) { return this.row(code).getByText("Không có ảnh", { exact: true }); }
  async goto() { await this.open("/admin/orders"); }
  async openOrder(code: string) { await this.openRowAction(code, "View Details"); }
}
