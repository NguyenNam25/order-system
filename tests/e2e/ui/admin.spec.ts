import { test, expect } from "@/tests/fixtures/test";
import { uiProduct, uiCustomer, updatedCustomerName, orderCustomerName } from "@/tests/test-data/common";

test.beforeEach("Đăng nhập ADMIN trước mỗi test quản trị", async ({ admin, signIn }) => {
  await test.step("Chuẩn bị phiên ADMIN riêng cho test", async () => {
    await signIn(admin);
  });
});

test.describe("Admin UI", () => {
  test("Create, search, update and delete a category", async ({ data, adminCategoriesPage: categories }) => {
    await test.step("Mở trang quản lý danh mục", async () => {
      await categories.goto();
    });
    await test.step("Mở form thêm danh mục", async () => {
      await categories.addButton.click();
    });
    await test.step("Gửi form lưu danh mục", async () => {
      await categories.saveButton.click();
    });
    await test.step("Kiểm tra tên danh mục là thông tin bắt buộc", async () => {
      await expect(categories.nameInput).toHaveAttribute("aria-invalid", "true");
    });
    const name = data.name("ui-category");
    await test.step("Điền thông tin và lưu danh mục mới", async () => {
      await categories.saveCategory(name);
    });
    await test.step("Kiểm tra form danh mục đã đóng sau khi lưu", async () => {
      await expect(categories.dialog).toHaveCount(0);
    });
    await test.step("Tìm kiếm dữ liệu trong bảng", async () => {
      await categories.searchInput.fill(name);
    });
    await test.step("Kiểm tra danh mục xuất hiện trong bảng", async () => {
      await expect(categories.row(name)).toBeVisible();
    });
    await test.step("Mở thao tác sửa trên dòng dữ liệu", async () => {
      await categories.openRowAction(name, "Update");
    });
    const newName = data.name("ui-renamed-category");
    await test.step("Lưu tên danh mục mới", async () => {
      await categories.renameCategory(newName);
    });
    await test.step("Kiểm tra form danh mục đã đóng sau khi lưu", async () => {
      await expect(categories.dialog).toHaveCount(0);
    });
    await test.step("Tìm kiếm dữ liệu trong bảng", async () => {
      await categories.searchInput.fill(newName);
    });
    await test.step("Mở thao tác xóa trên dòng dữ liệu", async () => {
      await categories.openRowAction(newName, "Delete");
    });
    await test.step("Xác nhận xóa danh mục", async () => {
      await categories.confirmDeleteButton.click();
    });
    await test.step("Kiểm tra danh mục không còn trong bảng", async () => {
      await expect(categories.row(newName)).toHaveCount(0);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.category.count({ where: { name: newName } })).toBe(0);
    });
  });
  test("Admin creates a product and it is visible in the public store", async ({ data, adminProductsPage: products, productPage }) => {
    const category = await test.step("Chuẩn bị danh mục kiểm thử", async () => data.createCategory());
    await test.step("Mở trang quản lý sản phẩm", async () => {
      await products.goto();
    });
    const name = data.name("ui-product");
    await test.step("Điền thông tin và tạo sản phẩm", async () => {
      await products.createProduct({ ...uiProduct, name, categoryName: category.name });
    });
    await test.step("Kiểm tra form sản phẩm đã đóng sau khi lưu", async () => {
      await expect(products.dialog).toHaveCount(0);
    });
    await test.step("Tìm kiếm dữ liệu trong bảng", async () => {
      await products.searchInput.fill(name);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(products.row(name)).toBeVisible();
    });
    const product = await test.step("Đọc sản phẩm trong database", async () => data.db.product.findUniqueOrThrow({ where: { name } }));
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(productPage.heading).toHaveText(name);
    });
  });
  test("Admin creates and edits a customer through the user management dialogs", async ({ data, adminUsersPage: users }) => {
    const email = data.email("ui-user");
    await test.step("Mở trang quản lý người dùng", async () => {
      await users.goto();
    });
    await test.step("Điền thông tin và tạo người dùng", async () => {
      await users.createCustomer({ ...uiCustomer, email });
    });
    await test.step("Kiểm tra form người dùng đã đóng sau khi lưu", async () => {
      await expect(users.dialog).toHaveCount(0);
    });
    await test.step("Tìm kiếm dữ liệu trong bảng", async () => {
      await users.searchInput.fill(uiCustomer.fullname);
    });
    await test.step("Mở thao tác sửa trên dòng dữ liệu", async () => {
      await users.openRowAction(email, "Update");
    });
    await test.step("Lưu thông tin người dùng đã sửa", async () => {
      await users.renameCustomer(updatedCustomerName);
    });
    await test.step("Kiểm tra form người dùng đã đóng sau khi lưu", async () => {
      await expect(users.dialog).toHaveCount(0);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect((await data.db.user.findUniqueOrThrow({ where: { email } })).fullname).toBe(updatedCustomerName);
    });
  });
  test("Admin confirms a pending order and starts shipping", async ({ user, data, adminOrdersPage: orders }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Cập nhật người dùng trong database", async () => {
      await data.db.user.update({ where: { id: user.id }, data: { fullname: orderCustomerName } });
    });
    const order = await test.step("Chuẩn bị đơn hàng kiểm thử", async () => data.createOrder(user.id, "PENDING", product, 2));
    await test.step("Mở trang quản lý đơn hàng", async () => {
      await orders.goto();
    });
    await test.step("Tìm kiếm dữ liệu trong bảng", async () => {
      await orders.searchInput.fill(orderCustomerName);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(orders.missingImage(order.orderCode)).toBeVisible();
    });
    await test.step("Mở chi tiết đơn hàng", async () => {
      await orders.openOrder(order.orderCode);
    });
    await test.step("Xác nhận đơn hàng", async () => {
      await orders.confirmButton.click();
    });
    await test.step("Kiểm tra trạng thái đơn hàng đã lưu", async () => {
      await expect.poll(async () => (await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CONFIRMED");
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(orders.dialog).toHaveCount(0);
    });
    await test.step("Mở chi tiết đơn hàng", async () => {
      await orders.openOrder(order.orderCode);
    });
    await test.step("Xác nhận chuyển sang đang giao hàng", async () => {
      await orders.shippingButton.click();
    });
    await test.step("Kiểm tra tồn kho chỉ thay đổi theo kết quả đã lưu", async () => {
      await expect.poll(async () => (await data.db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("SHIPPING");
      expect((await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(8);
    });
  });
});
