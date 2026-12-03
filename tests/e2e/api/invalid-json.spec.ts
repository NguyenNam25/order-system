import { invalidJsonBodies, jsonMutationEndpoints } from "@/tests/test-data/invalid-json.cases";
import { test, expect } from "@/tests/fixtures/test";
test.describe("JSON request validation", () => {
  for (const body of invalidJsonBodies) {
    test(`JSON mutation routes reject ${body} with 400`, async ({ adminRequest, admin, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
      const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(admin.id));
      const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(admin.id, product.id));
      const endpoints = jsonMutationEndpoints({ productId: product.id, categoryId: product.categoryId, userId: admin.id, orderId: order.id, itemId: item.id });
      for (const [method, url] of endpoints) {
        await test.step(`${method} ${url}`, async () => {
          const response = await adminRequest.fetch(url, { method, headers: { "content-type": "application/json" }, data: body });
          expect(response.status()).toBe(400);
        });
      }
      await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
        expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(10);
        expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING");
      });
    });
  }
});
