import { protectedRoutes, adminRoutes, tokenKinds, sessionProtectedUrls } from "@/tests/test-data/auth.cases";
import jwt from "jsonwebtoken";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID } from "@/tests/test-data/common";
import { login } from "@/tests/utils/auth";
// Use nonexistent IDs so a permission regression cannot delete real records.
const protectedUrl = (url: string) => url.replaceAll("/1", `/${MISSING_ID}`);
test.describe("Authentication and permissions", () => {
  for (const [method, url] of protectedRoutes) {
    test(`Guest cannot ${method} ${url}`, async ({ request }) => {
      const response = await test.step(`Gửi yêu cầu HTTP ${protectedUrl(url)}`, async () => request.fetch(protectedUrl(url), { method }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(401);
      });
    });
  }
  for (const [method, url] of adminRoutes) {
    test(`Customer cannot ${method} ${url}`, async ({ userRequest }) => {
      await test.step(`Gửi yêu cầu HTTP ${protectedUrl(url)} và kiểm tra phản hồi`, async () => {
        expect((await userRequest.fetch(protectedUrl(url), { method })).status()).toBe(403);
      });
    });
  }
  test("Logout clears the cookie and prevents access to /me", async ({ userRequest }) => {
    const response = await test.step("Gửi POST /api/logout", async () => userRequest.post("/api/logout"));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual({ success: true });
    });
    await test.step("Kiểm tra cookie và trạng thái phiên", async () => {
      expect((await userRequest.storageState()).cookies.some((cookie) => cookie.name === "token")).toBe(false);
    });
    await test.step("Gửi GET /api/me và kiểm tra phản hồi", async () => {
      expect((await userRequest.get("/api/me")).status()).toBe(401);
    });
  });
  test("Logout is idempotent for an anonymous session", async ({ request }) => {
    await test.step("Gửi POST /api/logout và kiểm tra phản hồi", async () => {
      expect((await request.post("/api/logout")).status()).toBe(200);
    });
    await test.step("Gửi POST /api/logout và kiểm tra phản hồi", async () => {
      expect((await request.post("/api/logout")).status()).toBe(200);
    });
  });
  for (const kind of tokenKinds) {
    test(`${kind} token cannot authenticate`, async ({ request }) => {
      const secret = process.env.JWT_SECRET!;
      const token = kind === "invalid" ? "not-a-jwt" : jwt.sign({ userId: kind === "string-user-id" ? "123" : MISSING_ID }, secret, { expiresIn: kind === "expired" ? -1 : "1m" });
      await test.step("Gửi GET /api/me và kiểm tra phản hồi", async () => {
        expect((await request.get("/api/me", { headers: { cookie: `token=${token}` } })).status()).toBe(401);
      });
    });
  }
  test("A role claimed in a JWT cannot grant admin permissions", async ({ request, user }) => {
    const token = jwt.sign({ userId: user.id, role: "ADMIN" }, process.env.JWT_SECRET!, { expiresIn: "1m" });
    await test.step("Gửi GET /api/users và kiểm tra phản hồi", async () => {
      expect((await request.get("/api/users", { headers: { cookie: `token=${token}` } })).status()).toBe(403);
    });
  });
  test("Inactive account cannot log in", async ({ request, data }) => {
    const user = await test.step("Chuẩn bị tài khoản kiểm thử", async () => data.createUser("USER", false));
    const response = await test.step("Gửi POST /api/login", async () => request.post("/api/login", { data: { email: user.email, password: user.plainPassword } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(403);
      expect(await response.json()).toEqual({ message: "Tài khoản đã bị vô hiệu hóa" });
    });
    await test.step("Kiểm tra cookie và trạng thái phiên", async () => {
      expect(response.headers()["set-cookie"]).toBeUndefined();
    });
  });
  test("An existing session stops working after the account is disabled", async ({ userRequest, user, data }) => {
    await test.step("Cập nhật người dùng trong database", async () => {
      await data.db.user.update({ where: { id: user.id }, data: { isActive: false } });
    });
    for (const url of sessionProtectedUrls) {
      await test.step(`Gửi GET ${url} và kiểm tra phản hồi`, async () => {
        expect((await userRequest.get(url)).status()).toBe(401);
      });
    }
  });
  test("A deleted account cannot reuse its session", async ({ request, user, data }) => {
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await login(request, user);
    });
    await test.step("Xóa người dùng trong database", async () => {
      await data.db.user.delete({ where: { id: user.id } });
    });
    await test.step("Gửi GET /api/me và kiểm tra phản hồi", async () => {
      expect((await request.get("/api/me")).status()).toBe(401);
    });
  });
});
