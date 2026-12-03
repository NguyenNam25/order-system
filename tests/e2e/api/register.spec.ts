import { invalidFields, invalidRegistrationBodies } from "@/tests/test-data/register.cases";
import bcrypt from "bcrypt";
import { test, expect } from "@/tests/fixtures/test";
import { TEST_PASSWORD } from "@/tests/test-data/common";
test.describe("Registration", () => {
  test("Registers a customer, hashes the password, and supports login", async ({ request, data }) => {
    const payload = { fullname: "Nguyễn Văn An", email: data.email(), phone: "0901234567", password: TEST_PASSWORD, role: "ADMIN", isActive: false };
    const response = await test.step("Gửi POST /api/register", async () => request.post("/api/register", { data: payload }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(201);
    });
    const body = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(body).toEqual({ id: expect.any(Number), fullname: payload.fullname, email: payload.email, phone: payload.phone, role: "USER" });
    });
    await test.step("Kiểm tra cookie và trạng thái phiên", async () => {
      expect(response.headers()["set-cookie"]).toBeUndefined();
    });
    const stored = await test.step("Đọc người dùng trong database", async () => data.db.user.findUniqueOrThrow({ where: { id: body.id } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(stored.isActive).toBe(true);
      expect(stored.password).not.toBe(TEST_PASSWORD);
      expect(await bcrypt.compare(TEST_PASSWORD, stored.password)).toBe(true);
    });
    await test.step("Gửi POST /api/login và kiểm tra phản hồi", async () => {
      expect((await request.post("/api/login", { data: { email: payload.email, password: TEST_PASSWORD } })).status()).toBe(200);
    });
  });
  test("Rejects a duplicate email without overwriting its owner", async ({ request, user, data }) => {
    const response = await test.step("Gửi POST /api/register", async () => request.post("/api/register", { data: { fullname: "Another Customer", email: user.email, phone: "0901234567", password: TEST_PASSWORD } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(400);
      expect(await response.json()).toEqual({ message: "Email đã được sử dụng" });
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect((await data.db.user.findUniqueOrThrow({ where: { id: user.id } })).fullname).toBe(user.fullname);
    });
  });
  for (const input of invalidFields) {
    test(`Rejects ${input.name}`, async ({ request, data }) => {
      const email = data.email();
      const response = await test.step("Gửi POST /api/register", async () => request.post("/api/register", { data: { fullname: "Test Customer", email, phone: "0901234567", password: TEST_PASSWORD, [input.field]: input.value } }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(400);
        expect(await response.json()).toEqual({ message: "Thông tin đăng ký không hợp lệ" });
      });
      await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
        expect(await data.db.user.findUnique({ where: { email } })).toBeNull();
      });
    });
  }
  for (const body of invalidRegistrationBodies) {
    test(`Rejects invalid JSON body ${body}`, async ({ request }) => {
      await test.step("Gửi POST /api/register và kiểm tra phản hồi", async () => {
        expect((await request.post("/api/register", { headers: { "content-type": "application/json" }, data: body })).status()).toBe(400);
      });
    });
  }
});
