import { statuses, adminTransitions, userTransitions, roles, orderIdCases, invalidStatusBodies, returnMethods } from "@/tests/test-data/orders.cases";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID } from "@/tests/test-data/common";
import { login } from "@/tests/utils/auth";
for (const role of roles) {
  test.describe(`${role} order transition matrix`, () => {
    for (const from of statuses) {
      for (const to of statuses) {
        test(`${from} -> ${to}`, async ({ request, data }) => {
          const owner = await test.step("Chuẩn bị tài khoản kiểm thử", async () => data.createUser(role));
          await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
            await login(request, owner);
          });
          const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(owner.id, from));
          const allowed = (role === "ADMIN" ? adminTransitions : userTransitions)[from].includes(to);
          const response = await test.step(`Gửi PATCH /api/orders/${order.id}`, async () => request.patch(`/api/orders/${order.id}`, {
            data: { status: to, ...(to === "RETURN_APPROVED" ? { returnMethod: "REFUND" } : {}) },
          }));
          await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
            expect(response.status()).toBe(allowed ? 200 : role === "ADMIN" ? 400 : 403);
          });
          const stored = await test.step("Đọc đơn hàng trong database", async () => data.db.order.findUniqueOrThrow({ where: { id: order.id } }));
          await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
            expect(stored.status).toBe(allowed ? to : from);
            if (allowed && to === "CANCELLED")
              expect(stored.role).toBe(role);
            if (allowed && to === "RETURN_APPROVED")
              expect(stored.returnMethod).toBe("REFUND");
          });
        });
      }
    }
  });
}
test.describe("Order validation and ownership", () => {
  test("Customer cannot change another customer's order", async ({ userRequest, otherUser, data }) => {
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(otherUser.id));
    await test.step(`Gửi PATCH /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.patch(`/api/orders/${order.id}`, { data: { status: "CANCELLED" } })).status()).toBe(403);
    });
    await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
      expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING");
    });
  });
  for (const id of orderIdCases) {
    test(`Handles order ID ${id} on status update and delete`, async ({ adminRequest }) => {
      const status = id === String(MISSING_ID) ? 404 : 400;
      await test.step(`Gửi PATCH /api/orders/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.patch(`/api/orders/${id}`, { data: { status: "CANCELLED" } })).status()).toBe(status);
      });
      await test.step(`Gửi DELETE /api/orders/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/orders/${id}`)).status()).toBe(status);
      });
    });
  }
  for (const body of invalidStatusBodies) {
    test(`Rejects invalid status payload ${JSON.stringify(body)}`, async ({ adminRequest, user, data }) => {
      const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "RETURN_REQUESTED"));
      await test.step(`Gửi PATCH /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.patch(`/api/orders/${order.id}`, { data: body })).status()).toBe(400);
      });
      await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
        expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("RETURN_REQUESTED");
      });
    });
  }
  test("Cancellation and return notes are persisted", async ({ userRequest, user, adminRequest, data }) => {
    const pending = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id));
    await test.step(`Gửi PATCH /api/orders/${pending.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.patch(`/api/orders/${pending.id}`, { data: { status: "CANCELLED", cancelNote: "Ordered by mistake" } })).status()).toBe(200);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.findUniqueOrThrow({ where: { id: pending.id } })).toMatchObject({ role: "USER", cancelNote: "Ordered by mistake" });
    });
    const completed = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "COMPLETED"));
    await test.step(`Gửi PATCH /api/orders/${completed.id} và kiểm tra phản hồi`, async () => {
      expect((await userRequest.patch(`/api/orders/${completed.id}`, { data: { status: "RETURN_REQUESTED", returnNote: "Faulty product" } })).status()).toBe(200);
    });
    await test.step(`Gửi PATCH /api/orders/${completed.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.patch(`/api/orders/${completed.id}`, { data: { status: "RETURN_REJECTED", returnRejectNote: "Outside return policy" } })).status()).toBe(200);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.findUniqueOrThrow({ where: { id: completed.id } })).toMatchObject({ returnNote: "Faulty product", returnRejectNote: "Outside return policy" });
    });
  });
});
test.describe("Inventory and concurrency", () => {
  test("Confirming an order decrements stock once; repeated confirmation fails", async ({ adminRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 10 }));
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product, 2));
    const responses = await test.step("Gửi đồng thời các yêu cầu và chờ toàn bộ phản hồi", async () => Promise.all([1, 2].map(() => adminRequest.patch(`/api/orders/${order.id}`, { data: { status: "CONFIRMED" } }))));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(responses.map((response) => response.status()).sort()).toEqual([200, 400]);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(8);
      expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CONFIRMED");
    });
  });
  test("Two orders competing for the last unit cannot oversell", async ({ adminRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 1 }));
    const first = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product));
    const second = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product));
    const responses = await test.step("Gửi đồng thời các yêu cầu và chờ toàn bộ phản hồi", async () => Promise.all([first, second].map((order) => adminRequest.patch(`/api/orders/${order.id}`, { data: { status: "CONFIRMED" } }))));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(responses.map((response) => response.status()).sort()).toEqual([200, 400]);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(0);
    });
    const orders = await test.step("Đọc đơn hàng trong database", async () => data.db.order.findMany({ where: { id: { in: [first.id, second.id] } } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(orders.filter((order) => order.status === "CONFIRMED")).toHaveLength(1);
      expect(orders.filter((order) => order.status === "PENDING")).toHaveLength(1);
    });
  });
  test("Confirmation racing with cancellation has one winner and consistent stock", async ({ adminRequest, userRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 10 }));
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product, 2));
    const responses = await test.step("Gửi đồng thời các yêu cầu và chờ toàn bộ phản hồi", async () => Promise.all([
      adminRequest.patch(`/api/orders/${order.id}`, { data: { status: "CONFIRMED" } }),
      userRequest.patch(`/api/orders/${order.id}`, { data: { status: "CANCELLED" } }),
    ]));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(responses.filter((response) => response.status() === 200)).toHaveLength(1);
      expect(responses.every((response) => [200, 400, 403].includes(response.status()))).toBe(true);
    });
    const stored = await test.step("Đọc đơn hàng trong database", async () => data.db.order.findUniqueOrThrow({ where: { id: order.id } }));
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(stored.status === "CONFIRMED" ? 8 : 10);
    });
  });
  test("A multi-product stock failure rolls back the whole confirmation", async ({ adminRequest, user, data }) => {
    const available = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 10 }));
    const unavailable = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 0 }));
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", available, 2));
    await test.step("Tạo chi tiết đơn hàng trong database", async () => {
      await data.db.orderItem.create({ data: { orderId: order.id, productId: unavailable.id, quantity: 1, priceAtPurchase: unavailable.price } });
    });
    const response = await test.step(`Gửi PATCH /api/orders/${order.id}`, async () => adminRequest.patch(`/api/orders/${order.id}`, { data: { status: "CONFIRMED" } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(400);
      expect((await response.json()).message).toContain(unavailable.name);
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PENDING");
      expect((await data.db.product.findUniqueOrThrow({ where: { id: available.id } })).quantity).toBe(10);
    });
  });
  for (const method of returnMethods) {
    test(`${method} applies the correct inventory change exactly once`, async ({ adminRequest, user, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 8 }));
      const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "RETURN_REQUESTED", product, 2));
      const payload = { status: "RETURN_APPROVED", returnMethod: method };
      await test.step(`Gửi PATCH /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.patch(`/api/orders/${order.id}`, { data: payload })).status()).toBe(200);
      });
      await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
        expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(method === "REFUND" ? 10 : 8);
      });
      await test.step(`Gửi PATCH /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.patch(`/api/orders/${order.id}`, { data: payload })).status()).toBe(400);
      });
      await test.step(`Gửi DELETE /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/orders/${order.id}`)).status()).toBe(200);
      });
      await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
        expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(10);
      });
    });
  }
  for (const status of statuses.filter((status) => status !== "RETURN_APPROVED")) {
    test(`Deleting ${status} restores only inventory previously deducted`, async ({ adminRequest, user, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 8 }));
      const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, status, product, 2));
      await test.step(`Gửi DELETE /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/orders/${order.id}`)).status()).toBe(200);
      });
      await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
        expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(["PENDING", "CANCELLED"].includes(status) ? 8 : 10);
        expect(await data.db.order.findUnique({ where: { id: order.id } })).toBeNull();
        expect(await data.db.orderItem.count({ where: { orderId: order.id } })).toBe(0);
      });
      await test.step(`Gửi DELETE /api/orders/${order.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/orders/${order.id}`)).status()).toBe(404);
      });
    });
  }
});
