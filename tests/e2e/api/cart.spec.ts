import { invalidCartQuantities, invalidCartProductIds } from "@/tests/test-data/cart.cases";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID } from "@/tests/test-data/common";
test.describe("Shopping cart", () => {
  test("New account has no cart; clearing it returns 404", async ({ userRequest }) => {
    await test.step("Gửi GET /api/cart và kiểm tra phản hồi", async () => {
      expect(await (await userRequest.get("/api/cart")).json()).toEqual({ cart: null });
    });
    await test.step("Gửi DELETE /api/cart/items và kiểm tra phản hồi", async () => {
      expect((await userRequest.delete("/api/cart/items")).status()).toBe(404);
    });
  });
  test("Add, accumulate quantity, update, select, remove and clear cart items", async ({ userRequest, user, data }) => {
    const first = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const second = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const added = await test.step("Gửi POST /api/cart", async () => userRequest.post("/api/cart", { data: { productId: first.id, quantity: 2 } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(added.status()).toBe(201);
    });
    const { cartItem } = await added.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(cartItem).toMatchObject({ productId: first.id, quantity: 2 });
    });
    const accumulated = await test.step("Gửi POST /api/cart", async () => userRequest.post("/api/cart", { data: { productId: first.id, quantity: 1 } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(accumulated.status()).toBe(201);
      expect((await accumulated.json()).cartItem).toMatchObject({ id: cartItem.id, quantity: 3 });
    });
    const updated = await test.step(`Gửi PUT /api/cart/items/${cartItem.id}`, async () => userRequest.put(`/api/cart/items/${cartItem.id}`, { data: { quantity: 4 } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(updated.status()).toBe(200);
      expect((await updated.json()).cartItem.quantity).toBe(4);
    });
    await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => {
      await data.createCartItem(user.id, second.id);
    });
    const selected = await test.step(`Gửi GET /api/cart?items=${cartItem.id}`, async () => userRequest.get(`/api/cart?items=${cartItem.id}`));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(selected.status()).toBe(200);
      expect((await selected.json()).cart.items).toHaveLength(1);
    });
    await test.step(`Gửi DELETE /api/cart/items/${cartItem.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.delete(`/api/cart/items/${cartItem.id}`)).status()).toBe(200);
    });
    await test.step("Gửi DELETE /api/cart/items và kiểm tra phản hồi", async () => {
      expect((await userRequest.delete("/api/cart/items")).status()).toBe(200);
    });
    await test.step("Gửi GET /api/cart và kiểm tra phản hồi", async () => {
      expect((await (await userRequest.get("/api/cart")).json()).cart.items).toEqual([]);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: first.id } })).quantity).toBe(10);
    });
  });
  test("Stock limits apply to accumulated cart quantities and updates", async ({ userRequest, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 2 }));
    const response = await test.step("Gửi POST /api/cart", async () => userRequest.post("/api/cart", { data: { productId: product.id, quantity: 2 } }));
    const { cartItem } = await response.json();
    await test.step("Gửi POST /api/cart và kiểm tra phản hồi", async () => {
      expect((await userRequest.post("/api/cart", { data: { productId: product.id, quantity: 1 } })).status()).toBe(400);
    });
    await test.step(`Gửi PUT /api/cart/items/${cartItem.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.put(`/api/cart/items/${cartItem.id}`, { data: { quantity: 3 } })).status()).toBe(400);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.cartItem.findUniqueOrThrow({ where: { id: cartItem.id } })).quantity).toBe(2);
    });
    const unavailable = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 0 }));
    await test.step("Gửi POST /api/cart và kiểm tra phản hồi", async () => {
      expect((await userRequest.post("/api/cart", { data: { productId: unavailable.id, quantity: 1 } })).status()).toBe(400);
    });
  });
  test("Another customer's items cannot be selected, modified, or deleted", async ({ userRequest, user, otherUser, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const own = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
    const other = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(otherUser.id, product.id));
    const selected = await test.step(`Gửi GET /api/cart?items=${other.id}`, async () => userRequest.get(`/api/cart?items=${other.id}`));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect((await selected.json()).cart.items).toEqual([]);
    });
    await test.step(`Gửi PUT /api/cart/items/${other.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.put(`/api/cart/items/${other.id}`, { data: { quantity: 2 } })).status()).toBe(404);
    });
    await test.step(`Gửi DELETE /api/cart/items/${other.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.delete(`/api/cart/items/${other.id}`)).status()).toBe(404);
    });
    await test.step("Gửi DELETE /api/cart/items và kiểm tra phản hồi", async () => {
      expect((await userRequest.delete("/api/cart/items")).status()).toBe(200);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.cartItem.findUnique({ where: { id: own.id } })).toBeNull();
      expect(await data.db.cartItem.findUnique({ where: { id: other.id } })).not.toBeNull();
    });
  });
  for (const quantity of invalidCartQuantities) {
    test(`Rejects cart quantity ${JSON.stringify(quantity)} on add and update`, async ({ userRequest, user, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
      const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
      await test.step("Gửi POST /api/cart và kiểm tra phản hồi", async () => {
        expect((await userRequest.post("/api/cart", { data: { productId: product.id, quantity } })).status()).toBe(400);
      });
      await test.step(`Gửi PUT /api/cart/items/${item.id} và kiểm tra phản hồi`, async () => {
        expect((await userRequest.put(`/api/cart/items/${item.id}`, { data: { quantity } })).status()).toBe(400);
      });
      await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
        expect((await data.db.cartItem.findUniqueOrThrow({ where: { id: item.id } })).quantity).toBe(1);
      });
    });
  }
  test("Missing products and cart items return 404", async ({ userRequest }) => {
    await test.step("Gửi POST /api/cart và kiểm tra phản hồi", async () => {
      expect((await userRequest.post("/api/cart", { data: { productId: MISSING_ID, quantity: 1 } })).status()).toBe(404);
    });
    await test.step(`Gửi PUT /api/cart/items/${MISSING_ID} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.put(`/api/cart/items/${MISSING_ID}`, { data: { quantity: 1 } })).status()).toBe(404);
    });
    await test.step(`Gửi DELETE /api/cart/items/${MISSING_ID} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.delete(`/api/cart/items/${MISSING_ID}`)).status()).toBe(404);
    });
  });
  test("Invalid product and cart item IDs are rejected", async ({ userRequest }) => {
    for (const productId of invalidCartProductIds) {
      await test.step("Gửi POST /api/cart và kiểm tra phản hồi", async () => {
        expect((await userRequest.post("/api/cart", { data: { productId, quantity: 1 } })).status()).toBe(400);
      });
    }
    await test.step("Gửi PUT /api/cart/items/abc và kiểm tra phản hồi", async () => {
      expect((await userRequest.put("/api/cart/items/abc", { data: { quantity: 1 } })).status()).toBe(400);
    });
    await test.step("Gửi DELETE /api/cart/items/abc và kiểm tra phản hồi", async () => {
      expect((await userRequest.delete("/api/cart/items/abc")).status()).toBe(400);
    });
  });
});
