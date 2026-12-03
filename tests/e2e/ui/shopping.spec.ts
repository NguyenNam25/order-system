import { test, expect } from "@/tests/fixtures/test";
import { delivery, cancellationReason, returnReason } from "@/tests/test-data/common";

test.beforeEach("Đăng nhập USER trước mỗi test mua hàng", async ({ user, signIn }) => {
  await test.step("Chuẩn bị phiên USER riêng cho test", async () => {
    await signIn(user);
  });
});

test.describe("Cart and checkout UI", () => {
  test("Empty cart displays a shopping action", async ({ cartPage }) => {
    await test.step("Mở trang giỏ hàng", async () => {
      await cartPage.goto();
    });
    await test.step("Kiểm tra trạng thái giỏ hàng trống", async () => {
      await expect(cartPage.emptyHeading).toBeVisible();
      await expect(cartPage.exploreButton).toBeVisible();
    });
  });
  test("Updates quantity, selects an item, and removes it", async ({ user, data, cartPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
    await test.step("Mở trang giỏ hàng", async () => {
      await cartPage.goto();
    });
    await test.step("Kiểm tra quyền thanh toán theo sản phẩm đã chọn", async () => {
      await expect(cartPage.checkoutButton).toBeDisabled();
    });
    await test.step("Tăng số lượng sản phẩm", async () => {
      await cartPage.increaseButton.click();
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      await expect.poll(async () => (await data.db.cartItem.findUniqueOrThrow({ where: { id: item.id } })).quantity).toBe(2);
    });
    await test.step("Chọn tất cả sản phẩm trong giỏ", async () => {
      await cartPage.selectAllCheckbox.check();
    });
    await test.step("Kiểm tra quyền thanh toán theo sản phẩm đã chọn", async () => {
      await expect(cartPage.checkoutButton).toBeEnabled();
    });
    await test.step("Giảm số lượng sản phẩm", async () => {
      await cartPage.decreaseButton.click();
    });
    await test.step("Xóa sản phẩm khỏi giỏ", async () => {
      await cartPage.removeButton.click();
    });
    await test.step("Kiểm tra trạng thái giỏ hàng trống", async () => {
      await expect(cartPage.emptyHeading).toBeVisible();
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.cartItem.findUnique({ where: { id: item.id } })).toBeNull();
    });
  });
  test("Clear cart removes all items", async ({ user, data, cartPage }) => {
    const first = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const second = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => {
      await data.createCartItem(user.id, first.id);
    });
    await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => {
      await data.createCartItem(user.id, second.id);
    });
    await test.step("Mở trang giỏ hàng", async () => {
      await cartPage.goto();
    });
    await test.step("Chọn tất cả sản phẩm trong giỏ", async () => {
      await cartPage.selectAllCheckbox.check();
    });
    await test.step("Xóa tất cả sản phẩm đã chọn", async () => {
      await cartPage.clearButton.click();
    });
    await test.step("Kiểm tra trạng thái giỏ hàng trống", async () => {
      await expect(cartPage.emptyHeading).toBeVisible();
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.cartItem.count({ where: { cart: { userId: user.id } } })).toBe(0);
    });
  });
  test("Customer completes checkout and sees the order in their history", async ({ page, user, data, cartPage, checkoutPage, ordersPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ price: 125000 }));
    const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id, 2));
    await test.step("Mở trang giỏ hàng", async () => {
      await cartPage.goto();
    });
    await test.step("Chọn tất cả sản phẩm trong giỏ", async () => {
      await cartPage.selectAllCheckbox.check();
    });
    await test.step("Chuyển sang thông tin thanh toán", async () => {
      await cartPage.checkoutButton.click();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/cart/payment-info?items=" + item.id);
    });
    await test.step("Điền thông tin giao hàng", async () => {
      await checkoutPage.fillShipping(delivery);
    });
    const response = await test.step("Gửi yêu cầu đặt hàng", async () => checkoutPage.placeOrder());
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(201);
    });
    const { order } = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(order).toMatchObject({ total: 250000, userId: user.id, status: "PENDING", address: delivery.address });
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/cart/notice");
    });
    await test.step("Kiểm tra thông báo đặt hàng thành công", async () => {
      await expect(checkoutPage.successHeading).toBeVisible();
    });
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Kiểm tra đơn vừa đặt xuất hiện trong lịch sử", async () => {
      await expect(ordersPage.orderCode(order.orderCode)).toBeVisible();
    });
  });
  test("Checkout cannot submit while the delivery address is empty", async ({ user, data, checkoutPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const item = await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => data.createCartItem(user.id, product.id));
    await test.step("Mở trang thanh toán", async () => {
      await checkoutPage.goto([item.id]);
    });
    await test.step("Gửi form đặt hàng để kiểm tra thông tin bắt buộc", async () => {
      await checkoutPage.submitButton.click();
    });
    await test.step("Kiểm tra form yêu cầu nhập địa chỉ giao hàng", async () => {
      await expect(checkoutPage.addressInput).toBeFocused();
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.order.count({ where: { userId: user.id } })).toBe(0);
    });
  });
  test("Checkout without selected items redirects back to the cart", async ({ page, checkoutPage }) => {
    await test.step("Mở trang thanh toán", async () => {
      await checkoutPage.goto();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/cart");
    });
  });
});
test.describe("Customer order UI", () => {
  test("Order detail opens with keyboard and cancellation records the reason", async ({ user, data, ordersPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product));
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Mở chi tiết đơn hàng", async () => {
      await ordersPage.openOrder(order.orderCode, true);
    });
    await test.step("Gửi yêu cầu hủy đơn kèm lý do", async () => {
      await ordersPage.cancelOrder(cancellationReason);
    });
    await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
      await expect.poll(async () => (await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CANCELLED");
      expect(await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).toMatchObject({ cancelNote: cancellationReason, role: "USER" });
    });
  });
  test("Customer confirms receiving a shipping order", async ({ user, data, ordersPage }) => {
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "SHIPPING"));
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Mở nhóm đơn đang giao", async () => {
      await ordersPage.shippingTab.click();
    });
    await test.step("Mở chi tiết đơn hàng", async () => {
      await ordersPage.openOrder(order.orderCode);
    });
    await test.step("Xác nhận đã nhận hàng", async () => {
      await ordersPage.receiveButton.click();
    });
    await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
      await expect.poll(async () => (await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("COMPLETED");
    });
  });
  test("Customer requests a return and must supply a reason", async ({ user, data, ordersPage }) => {
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "COMPLETED"));
    await test.step("Mở trang đơn hàng của tôi", async () => {
      await ordersPage.goto();
    });
    await test.step("Mở nhóm đơn đã giao", async () => {
      await ordersPage.completedTab.click();
    });
    await test.step("Mở chi tiết đơn hàng", async () => {
      await ordersPage.openOrder(order.orderCode);
    });
    await test.step("Mở form yêu cầu trả hàng", async () => {
      await ordersPage.returnButton.click();
    });
    await test.step("Gửi yêu cầu trả hàng", async () => {
      await ordersPage.submitReturnButton.click();
    });
    await test.step("Kiểm tra yêu cầu nhập lý do trả hàng", async () => {
      await expect(ordersPage.returnReasonError).toBeVisible();
    });
    await test.step("Nhập lý do trả hàng", async () => {
      await ordersPage.returnReasonInput.fill(returnReason);
    });
    await test.step("Gửi yêu cầu trả hàng", async () => {
      await ordersPage.submitReturnButton.click();
    });
    await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
      await expect.poll(async () => (await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("RETURN_REQUESTED");
      expect((await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).returnNote).toBe(returnReason);
    });
  });
});
