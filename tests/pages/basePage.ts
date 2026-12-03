import type { Page } from "@playwright/test";

export class BasePage {
  constructor(readonly page: Page) {}

  get errorToast() { return this.page.locator('[data-sonner-toast][data-type="error"]'); }
  get dialog() { return this.page.getByRole("dialog"); }
  async open(path: string) { return this.page.goto(path); }
}
