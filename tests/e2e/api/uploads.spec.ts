import { allowedMimeTypes, invalidUploadFiles, invalidImageUrls, unsafeImageFilenames } from "@/tests/test-data/uploads.cases";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID, PNG } from "@/tests/test-data/common";
test.describe("Product images and uploads", () => {
  for (const mimeType of allowedMimeTypes) {
    test(`Admin uploads and publicly reads ${mimeType}`, async ({ adminRequest, request, data }) => {
      const response = await test.step("Gửi POST /api/uploads/products", async () => adminRequest.post("/api/uploads/products", { multipart: { file: { name: "untrusted-original-name.exe", mimeType, buffer: PNG } } }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(200);
      });
      const { imageUrl } = await response.json();
      data.trackUpload(imageUrl);
      const extension = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[mimeType];
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(imageUrl).toMatch(new RegExp(`^/api/uploads/products/[a-f0-9-]+\\.${extension}$`));
      });
      const image = await test.step(`Gửi GET ${imageUrl}`, async () => request.get(imageUrl));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(image.status()).toBe(200);
        expect(image.headers()["content-type"]).toBe(mimeType);
        expect(image.headers()["x-content-type-options"]).toBe("nosniff");
        expect(await image.body()).toEqual(PNG);
      });
    });
  }
  test("Uploaded image can be attached to a product and deleted with its file", async ({ adminRequest, request, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const upload = await test.step("Gửi POST /api/uploads/products", async () => adminRequest.post("/api/uploads/products", { multipart: { file: { name: "test.png", mimeType: "image/png", buffer: PNG } } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(upload.status()).toBe(200);
    });
    const { imageUrl } = await upload.json();
    data.trackUpload(imageUrl);
    const attached = await test.step(`Gửi POST /api/products/${product.id}/images`, async () => adminRequest.post(`/api/products/${product.id}/images`, { data: { imageUrl: ` ${imageUrl} ` } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(attached.status()).toBe(201);
    });
    const image = await attached.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(image).toMatchObject({ productId: product.id, imageUrl });
    });
    const detail = await test.step(`Gửi GET /api/products/${product.id}`, async () => request.get(`/api/products/${product.id}`));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect((await detail.json()).images).toContainEqual(image);
    });
    await test.step(`Gửi DELETE /api/products/${product.id}/images/${image.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${product.id}/images/${image.id}`)).status()).toBe(200);
    });
    await test.step(`Gửi GET ${imageUrl} và kiểm tra phản hồi`, async () => {
      expect((await request.get(imageUrl)).status()).toBe(404);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.productImage.findUnique({ where: { id: image.id } })).toBeNull();
    });
  });
  test("Deleting a product deletes its attached image records and files", async ({ adminRequest, request, data }) => {
    const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const upload = await test.step("Gửi POST /api/uploads/products", async () => adminRequest.post("/api/uploads/products", { multipart: { file: { name: "test.png", mimeType: "image/png", buffer: PNG } } }));
    const { imageUrl } = await upload.json();
    data.trackUpload(imageUrl);
    await test.step(`Gửi POST /api/products/${product.id}/images và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.post(`/api/products/${product.id}/images`, { data: { imageUrl } })).status()).toBe(201);
    });
    await test.step(`Gửi DELETE /api/products/${product.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${product.id}`)).status()).toBe(200);
    });
    await test.step(`Gửi GET ${imageUrl} và kiểm tra phản hồi`, async () => {
      expect((await request.get(imageUrl)).status()).toBe(404);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.productImage.count({ where: { productId: product.id } })).toBe(0);
    });
  });
  test("An image cannot be deleted through a different product", async ({ adminRequest, request, data }) => {
    const first = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const second = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
    const upload = await test.step("Gửi POST /api/uploads/products", async () => adminRequest.post("/api/uploads/products", { multipart: { file: { name: "test.png", mimeType: "image/png", buffer: PNG } } }));
    const { imageUrl } = await upload.json();
    data.trackUpload(imageUrl);
    const image = await test.step("Tạo ảnh sản phẩm trong database", async () => data.db.productImage.create({ data: { productId: first.id, imageUrl } }));
    await test.step(`Gửi DELETE /api/products/${second.id}/images/${image.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${second.id}/images/${image.id}`)).status()).toBe(404);
    });
    await test.step(`Gửi GET ${imageUrl} và kiểm tra phản hồi`, async () => {
      expect((await request.get(imageUrl)).status()).toBe(200);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.productImage.findUnique({ where: { id: image.id } })).not.toBeNull();
    });
  });
  for (const input of invalidUploadFiles) {
    test(`Rejects ${input.name}`, async ({ adminRequest }) => {
      await test.step("Gửi POST /api/uploads/products và kiểm tra phản hồi", async () => {
        expect((await adminRequest.post("/api/uploads/products", { multipart: { file: { name: "test.png", mimeType: input.mimeType, buffer: input.buffer } } })).status()).toBe(400);
      });
    });
  }
  test("Missing file and string-valued file fields are rejected", async ({ adminRequest }) => {
    await test.step("Gửi POST /api/uploads/products và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/uploads/products", { multipart: { other: "value" } })).status()).toBe(400);
    });
    await test.step("Gửi POST /api/uploads/products và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/uploads/products", { multipart: { file: "not-a-file" } })).status()).toBe(400);
    });
  });
  for (const imageUrl of invalidImageUrls) {
    test(`Rejects invalid image URL ${JSON.stringify(imageUrl)}`, async ({ adminRequest, data }) => {
      const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => data.createProduct());
      await test.step(`Gửi POST /api/products/${product.id}/images và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.post(`/api/products/${product.id}/images`, { data: { imageUrl } })).status()).toBe(400);
      });
      await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
        expect(await data.db.productImage.count({ where: { productId: product.id } })).toBe(0);
      });
    });
  }
  test("Invalid and missing product/image IDs are handled", async ({ adminRequest }) => {
    await test.step("Gửi POST /api/products/abc/images và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/products/abc/images", { data: { imageUrl: "/test.png" } })).status()).toBe(400);
    });
    await test.step(`Gửi POST /api/products/${MISSING_ID}/images và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.post(`/api/products/${MISSING_ID}/images`, { data: { imageUrl: "/test.png" } })).status()).toBe(404);
    });
    await test.step("Gửi DELETE /api/products/1/images/abc và kiểm tra phản hồi", async () => {
      expect((await adminRequest.delete("/api/products/1/images/abc")).status()).toBe(400);
    });
    await test.step(`Gửi DELETE /api/products/${MISSING_ID}/images/${MISSING_ID} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/products/${MISSING_ID}/images/${MISSING_ID}`)).status()).toBe(404);
    });
  });
  for (const filename of unsafeImageFilenames) {
    test(`Does not serve missing or unsafe filename ${filename}`, async ({ request }) => {
      await test.step(`Gửi GET /api/uploads/products/${filename} và kiểm tra phản hồi`, async () => {
        expect((await request.get(`/api/uploads/products/${filename}`)).status()).toBe(404);
      });
    });
  }
});
