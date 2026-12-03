import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID } from "@/tests/test-data/common";
test.describe("Product catalog UI", () => {
  test("Public catalog links to a product detail page", async ({ page, data, catalogPage, productPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Mở trang danh sách sản phẩm", async () => {
      await catalogPage.goto();
    });
    await test.step("Mở chi tiết sản phẩm từ danh sách", async () => {
      await catalogPage.openProduct(product.id);
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/products/" + product.id);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(productPage.heading).toHaveText(product.name);
      await expect(productPage.description(product.description)).toBeVisible();
    });
  });
  test("Quantity controls respect the minimum and available stock", async ({ data, productPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 2 }));
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await test.step("Kiểm tra giới hạn số lượng theo tồn kho", async () => {
      await expect(productPage.decreaseButton).toBeDisabled();
    });
    await test.step("Tăng số lượng sản phẩm", async () => {
      await productPage.increaseButton.click();
    });
    await test.step("Kiểm tra giới hạn số lượng theo tồn kho", async () => {
      await expect(productPage.increaseButton).toBeDisabled();
      await expect(productPage.decreaseButton).toBeEnabled();
    });
    await test.step("Giảm số lượng sản phẩm", async () => {
      await productPage.decreaseButton.click();
    });
    await test.step("Kiểm tra giới hạn số lượng theo tồn kho", async () => {
      await expect(productPage.decreaseButton).toBeDisabled();
    });
  });
  test("Out-of-stock detail prevents add-to-cart and offers contact", async ({ data, productPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct({ quantity: 0 }));
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await test.step("Kiểm tra giới hạn số lượng theo tồn kho", async () => {
      await expect(productPage.addButton).toBeDisabled();
      await expect(productPage.increaseButton).toBeDisabled();
      await expect(productPage.contactButton).toBeVisible();
      await expect(productPage.buyButton).toHaveCount(0);
    });
  });
  test("Guest add-to-cart preserves the product URL for login", async ({ page, data, productPage, navigation }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(navigation.loginLink).toBeVisible();
    });
    await test.step("Thêm sản phẩm vào giỏ hàng", async () => {
      await productPage.addButton.click();
    });
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/login?redirect=" + encodeURIComponent("/products/" + product.id));
    });
  });
  test("Customer adds the selected quantity and sees it in the cart", async ({ page, user, data, signIn, productPage, cartPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await signIn(user);
    });
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await test.step("Tăng số lượng sản phẩm", async () => {
      await productPage.increaseButton.click();
    });
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect((await productPage.addToCart()).status()).toBe(201);
    });
    await test.step("Mở trang giỏ hàng", async () => {
      await cartPage.goto();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(cartPage.productHeading(product.name)).toBeVisible();
    });
    const { cart } = await test.step("Gửi GET /api/cart", async () => (await page.request.get("/api/cart")).json());
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(cart.items).toEqual([expect.objectContaining({ productId: product.id, quantity: 2 })]);
    });
  });
  test("Buy now adds the item and opens the cart", async ({ page, user, data, signIn, productPage, cartPage }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await signIn(user);
    });
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(product.id);
    });
    await productPage.buyButton.click();
    await test.step("Kiểm tra trang đích sau thao tác", async () => {
      await expect(page).toHaveURL("/cart");
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(cartPage.productHeading(product.name)).toBeVisible();
    });
  });
  test("Empty catalog has an explicit empty state", async ({ catalogPage }) => {
    await test.step("Chuẩn bị phản hồi danh sách sản phẩm trống", async () => {
      await catalogPage.mockEmptyCatalog();
    });
    await test.step("Mở trang danh sách sản phẩm", async () => {
      await catalogPage.goto();
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(catalogPage.emptyHeading).toBeVisible();
    });
  });
  test("Missing product shows an error and a retry action", async ({ productPage }) => {
    await test.step("Mở trang chi tiết sản phẩm", async () => {
      await productPage.goto(MISSING_ID);
    });
    await test.step("Kiểm tra nội dung và trạng thái giao diện", async () => {
      await expect(productPage.errorHeading).toBeVisible({ timeout: 15000 });
      await expect(productPage.retryButton).toBeVisible();
    });
  });
});
