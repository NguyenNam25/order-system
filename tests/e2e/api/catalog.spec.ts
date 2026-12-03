import { invalidCategoryNames, resourceIdCases, invalidInputs } from "@/tests/test-data/catalog.cases";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID } from "@/tests/test-data/common";
test.describe("Categories", () => {
  test("Admin can create, read, rename and delete a category", async ({ adminRequest, request, data }) => {
    const name = data.name("category");
    const created = await test.step("Gửi POST /api/categories", async () => adminRequest.post("/api/categories", { data: { name: `  ${name}  ` } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(created.status()).toBe(201);
    });
    const category = await created.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(category).toMatchObject({ id: expect.any(Number), name });
    });
    await test.step(`Gửi GET /api/categories/${category.id} và kiểm tra phản hồi`, async () => {
      expect(await (await request.get(`/api/categories/${category.id}`)).json()).toEqual(category);
    });
    const list = await test.step("Gửi GET /api/categories", async () => request.get("/api/categories"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(list.status()).toBe(200);
      expect(await list.json()).toContainEqual(category);
    });
    const newName = data.name("renamed-category");
    const updated = await test.step(`Gửi PUT /api/categories/${category.id}`, async () => adminRequest.put(`/api/categories/${category.id}`, { data: { name: ` ${newName} ` } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(updated.status()).toBe(200);
      expect(await updated.json()).toMatchObject({ id: category.id, name: newName });
    });
    await test.step(`Gửi DELETE /api/categories/${category.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/categories/${category.id}`)).status()).toBe(200);
    });
    await test.step(`Gửi GET /api/categories/${category.id} và kiểm tra phản hồi`, async () => {
      expect((await request.get(`/api/categories/${category.id}`)).status()).toBe(404);
    });
  });
  test("Duplicate names are rejected on create and update", async ({ adminRequest, data }) => {
    const first = await test.step("Chuẩn bị danh mục kiểm thử", async () => data.createCategory());
    const second = await test.step("Chuẩn bị danh mục kiểm thử", async () => data.createCategory());
    await test.step("Gửi POST /api/categories và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/categories", { data: { name: first.name } })).status()).toBe(409);
    });
    await test.step(`Gửi PUT /api/categories/${second.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.put(`/api/categories/${second.id}`, { data: { name: first.name } })).status()).toBe(409);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect((await data.db.category.findUniqueOrThrow({ where: { id: second.id } })).name).toBe(second.name);
    });
  });
  test("A category used by a product cannot be deleted", async ({ adminRequest, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step(`Gửi DELETE /api/categories/${product.categoryId} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/categories/${product.categoryId}`)).status()).toBe(400);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.category.findUnique({ where: { id: product.categoryId } })).not.toBeNull();
    });
  });
  for (const name of invalidCategoryNames) {
    test(`Invalid category name ${JSON.stringify(name)} is rejected on create/update`, async ({ adminRequest, data }) => {
      const category = await test.step("Chuẩn bị danh mục kiểm thử", async () => data.createCategory());
      await test.step("Gửi POST /api/categories và kiểm tra phản hồi", async () => {
        expect((await adminRequest.post("/api/categories", { data: { name } })).status()).toBe(400);
      });
      await test.step(`Gửi PUT /api/categories/${category.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.put(`/api/categories/${category.id}`, { data: { name } })).status()).toBe(400);
      });
    });
  }
  for (const id of resourceIdCases) {
    test(`Category ID ${id} is handled on read/update/delete`, async ({ request, adminRequest, data }) => {
      const status = id === String(MISSING_ID) ? 404 : 400;
      await test.step(`Gửi GET /api/categories/${id} và kiểm tra phản hồi`, async () => {
        expect((await request.get(`/api/categories/${id}`)).status()).toBe(status);
      });
      await test.step(`Gửi PUT /api/categories/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.put(`/api/categories/${id}`, { data: { name: data.name("missing-category") } })).status()).toBe(status);
      });
      await test.step(`Gửi DELETE /api/categories/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/categories/${id}`)).status()).toBe(status);
      });
    });
  }
});
test.describe("Products", () => {
  test("Admin CRUD is reflected in the public catalog and detail", async ({ adminRequest, request, data }) => {
    const category = await test.step("Chuẩn bị danh mục kiểm thử", async () => data.createCategory());
    const payload = { name: data.name("product"), categoryId: category.id, price: 125000, quantity: 4, description: "Test description" };
    const response = await test.step("Gửi POST /api/products", async () => adminRequest.post("/api/products", { data: { ...payload, name: ` ${payload.name} ` } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(201);
    });
    const product = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(product).toMatchObject(payload);
    });
    const detail = await test.step(`Gửi GET /api/products/${product.id}`, async () => request.get(`/api/products/${product.id}`));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(detail.status()).toBe(200);
      expect(await detail.json()).toMatchObject({ ...payload, category, images: [] });
    });
    const list = await test.step("Gửi GET /api/products", async () => request.get("/api/products"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(list.status()).toBe(200);
      expect(await list.json()).toContainEqual(expect.objectContaining({ id: product.id, categoryId: category.id }));
    });
    const update = { ...payload, name: data.name("renamed-product"), price: 250000, quantity: 8, description: "Updated description" };
    const updated = await test.step(`Gửi PUT /api/products/${product.id}`, async () => adminRequest.put(`/api/products/${product.id}`, { data: update }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(updated.status()).toBe(200);
      expect(await updated.json()).toMatchObject(update);
    });
    await test.step(`Gửi DELETE /api/products/${product.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${product.id}`)).status()).toBe(200);
    });
    await test.step(`Gửi GET /api/products/${product.id} và kiểm tra phản hồi`, async () => {
      expect((await request.get(`/api/products/${product.id}`)).status()).toBe(404);
    });
  });
  test("Duplicate product names are rejected without changing existing products", async ({ adminRequest, data }) => {
    const first = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const second = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Gửi POST /api/products và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/products", { data: first })).status()).toBe(409);
    });
    await test.step(`Gửi PUT /api/products/${second.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.put(`/api/products/${second.id}`, { data: { ...second, name: first.name } })).status()).toBe(409);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect((await data.db.product.findUniqueOrThrow({ where: { id: second.id } })).name).toBe(second.name);
    });
  });
  test("Products referenced by carts or orders cannot be deleted", async ({ adminRequest, user, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    await test.step("Chuẩn bị sản phẩm trong giỏ kiểm thử", async () => {
      await data.createCartItem(user.id, product.id);
    });
    await test.step(`Gửi DELETE /api/products/${product.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${product.id}`)).status()).toBe(400);
    });
    await test.step("Xóa sản phẩm trong giỏ trong database", async () => {
      await data.db.cartItem.deleteMany({ where: { productId: product.id } });
    });
    await test.step("Chuẩn bị đơn hàng kiểm thử", async () => {
      await data.createOrder(user.id, "PENDING", product);
    });
    await test.step(`Gửi DELETE /api/products/${product.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${product.id}`)).status()).toBe(400);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.product.findUnique({ where: { id: product.id } })).not.toBeNull();
    });
  });
  for (const input of invalidInputs) {
    test(`Rejects ${input.name} on create and update`, async ({ adminRequest, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
      const payload = { ...product, name: data.name("invalid-product"), ...input.patch };
      await test.step("Gửi POST /api/products và kiểm tra phản hồi", async () => {
        expect((await adminRequest.post("/api/products", { data: payload })).status()).toBe(400);
      });
      await test.step(`Gửi PUT /api/products/${product.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.put(`/api/products/${product.id}`, { data: payload })).status()).toBe(400);
      });
      await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
        expect(await data.db.product.findUniqueOrThrow({ where: { id: product.id } })).toEqual(product);
      });
    });
  }
  for (const id of resourceIdCases) {
    test(`Product ID ${id} is handled on read/update/delete`, async ({ request, adminRequest }) => {
      const status = id === String(MISSING_ID) ? 404 : 400;
      await test.step(`Gửi GET /api/products/${id} và kiểm tra phản hồi`, async () => {
        expect((await request.get(`/api/products/${id}`)).status()).toBe(status);
      });
      await test.step(`Gửi PUT /api/products/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.put(`/api/products/${id}`, { data: {} })).status()).toBe(status);
      });
      await test.step(`Gửi DELETE /api/products/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/products/${id}`)).status()).toBe(status);
      });
    });
  }
});
