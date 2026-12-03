import { BasePage } from "../basePage";

export class BaseAdminPage extends BasePage {
  row(text: string) { return this.page.getByRole("row").filter({ hasText: text }); }
  async openRowAction(text: string, action: "Update" | "Delete" | "View Details") {
    await this.row(text).getByRole("button", { name: "Open menu actions" }).click();
    await this.page.getByRole("menuitem", { name: action, exact: true }).click();
  }
}
