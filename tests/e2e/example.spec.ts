import { test, expect } from "@/tests/fixtures/test";
test("Home page exposes the product catalog", async ({ page, navigation }) => {
  const response = await test.step("Mở trang /", async () => page.goto("/"));
  await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
    expect(response?.status()).toBe(200);
  });
  await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
    await expect(navigation.catalogLink).toBeVisible();
  });
});
test("Unknown page returns 404", async ({ page }) => {
  const response = await test.step("Mở trang /this-page-does-not-exist", async () => page.goto("/this-page-does-not-exist"));
  await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
    expect(response?.status()).toBe(404);
  });
});
