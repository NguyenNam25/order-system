import { shipping, orderStatusFilters, invalidInputs } from "@/tests/test-data/checkout.cases";
import { test, expect } from "@/tests/fixtures/test";
test.describe("Checkout and order history", () => {
  test("Checkout uses server prices, buys selected items only, and creates a pending order", async ({ userRequest, user, otherUser, adminRequest, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ price: 125000, quantity: 5 }));
    const second = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const selected = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id, 2));
    const unselected = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, second.id));
    const response = await test.step("Gửi POST /api/orders", async () => userRequest.post("/api/orders", { data: { ...shipping, itemIds: [selected.id], total: 1, status: "COMPLETED", userId: otherUser.id } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(201);
    });
    const { order } = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(order).toMatchObject({ ...shipping, userId: user.id, total: 250000, status: "PENDING", orderCode: expect.stringMatching(/^ORD-\d{6}-A[0-9A-Z]{6,}$/) });
      expect(order.items).toEqual([expect.objectContaining({ productId: product.id, quantity: 2, priceAtPurchase: 125000 })]);
    });
    const cart = await test.step("Gửi GET /api/cart", async () => (await (await userRequest.get("/api/cart")).json()).cart);
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(cart.items).toEqual([expect.objectContaining({ id: unselected.id })]);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(5);
    });
    const history = await test.step("Gửi GET /api/orders/me", async () => userRequest.get("/api/orders/me"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(history.status()).toBe(200);
      expect((await history.json()).orders).toContainEqual(expect.objectContaining({ id: order.id }));
    });
    const allOrders = await test.step("Gửi GET /api/orders?status=PENDING", async () => adminRequest.get("/api/orders?status=PENDING"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(allOrders.status()).toBe(200);
      expect((await allOrders.json()).orders).toContainEqual(expect.objectContaining({ id: order.id }));
    });
    await test.step("Gửi POST /api/orders và kiểm tra phản hồi", async () => {
      expect((await userRequest.post("/api/orders", { data: { ...shipping, itemIds: [selected.id] } })).status()).toBe(400);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.count({ where: { userId: user.id } })).toBe(1);
    });
  });
  test("Customer history includes only their own orders", async ({ userRequest, user, otherUser, data }) => {
    const own = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id));
    const other = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(otherUser.id));
    const response = await test.step("Gửi GET /api/orders/me", async () => userRequest.get("/api/orders/me"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(200);
    });
    const { orders } = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(orders).toHaveLength(1);
      expect(orders[0].id).toBe(own.id);
      expect(orders.some((order: {
        id: number;
      }) => order.id === other.id)).toBe(false);
      expect(orders[0].user).not.toHaveProperty("password");
    });
  });
  test("Admin filters by one or several statuses and rejects unknown status", async ({ adminRequest, user, data }) => {
    const pending = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING"));
    const cancelled = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "CANCELLED"));
    for (const status of orderStatusFilters) {
      const response = await test.step(`Gửi GET /api/orders?status=${status}`, async () => adminRequest.get(`/api/orders?status=${status}`));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(200);
      });
      const { orders } = await response.json();
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(orders.every((order: {
          status: string;
        }) => status.split(",").includes(order.status))).toBe(true);
        expect(orders).toContainEqual(expect.objectContaining({ id: pending.id }));
        if (status.includes(","))
          expect(orders).toContainEqual(expect.objectContaining({ id: cancelled.id }));
      });
    }
    await test.step("Gửi GET /api/orders?status=INVALID và kiểm tra phản hồi", async () => {
      expect((await adminRequest.get("/api/orders?status=INVALID")).status()).toBe(400);
    });
    await test.step("Gửi GET /api/orders?status= và kiểm tra phản hồi", async () => {
      expect((await adminRequest.get("/api/orders?status=")).status()).toBe(200);
    });
  });
  test("Checkout cannot buy another customer's cart item", async ({ userRequest, user, otherUser, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const own = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
    const other = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(otherUser.id, product.id));
    for (const itemIds of [[other.id], [own.id, other.id]]) {
      await test.step("Gửi POST /api/orders và kiểm tra phản hồi", async () => {
        expect((await userRequest.post("/api/orders", { data: { ...shipping, itemIds } })).status()).toBe(400);
      });
    }
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.count({ where: { userId: user.id } })).toBe(0);
      expect(await data.db.cartItem.count({ where: { id: { in: [own.id, other.id] } } })).toBe(2);
    });
  });
  test("Changed stock rejects checkout and preserves the entire cart", async ({ userRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 2 }));
    const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id, 2));
    await test.step("Cập nhật sản phẩm trong database", async () => {
      await data.db.product.update({ where: { id: product.id }, data: { quantity: 1 } });
    });
    const response = await test.step("Gửi POST /api/orders", async () => userRequest.post("/api/orders", { data: { ...shipping, itemIds: [item.id] } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(400);
      expect((await response.json()).message).toContain(product.name);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect(await data.db.order.count({ where: { userId: user.id } })).toBe(0);
      expect((await data.db.cartItem.findUniqueOrThrow({ where: { id: item.id } })).quantity).toBe(2);
    });
  });
  for (const input of invalidInputs) {
    test(`Rejects ${input.name} without changing cart or orders`, async ({ userRequest, user, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
      const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
      await test.step("Gửi POST /api/orders và kiểm tra phản hồi", async () => {
        expect((await userRequest.post("/api/orders", { data: { ...shipping, itemIds: [item.id], ...input.patch } })).status()).toBe(400);
      });
      await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
        expect(await data.db.order.count({ where: { userId: user.id } })).toBe(0);
        expect(await data.db.cartItem.findUnique({ where: { id: item.id } })).not.toBeNull();
      });
    });
  }
  test("Duplicate cart item IDs are rejected", async ({ userRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
    await test.step("Gửi POST /api/orders và kiểm tra phản hồi", async () => {
      expect((await userRequest.post("/api/orders", { data: { ...shipping, itemIds: [item.id, item.id] } })).status()).toBe(400);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.count({ where: { userId: user.id } })).toBe(0);
    });
  });
});
