import { profileMethods, userIdCases, invalidCurrentPasswords, invalidNewPasswords } from "@/tests/test-data/users.cases";
import bcrypt from "bcrypt";
import { test, expect } from "@/tests/fixtures/test";
import { MISSING_ID, TEST_PASSWORD } from "@/tests/test-data/common";
import { login } from "@/tests/utils/auth";
test.describe("User management", () => {
  test("Admin creates, reads, updates and deletes a user without exposing password hashes", async ({ adminRequest, data }) => {
    const payload = { fullname: "Test Customer", email: data.email(), phone: "0901234567", password: TEST_PASSWORD, role: "USER" };
    const response = await test.step("Gửi POST /api/users", async () => adminRequest.post("/api/users", { data: payload }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(201);
    });
    const user = await response.json();
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(user).toMatchObject({ fullname: payload.fullname, email: payload.email, phone: payload.phone, role: "USER" });
      expect(user).not.toHaveProperty("password");
    });
    const stored = await test.step("Đọc người dùng trong database", async () => data.db.user.findUniqueOrThrow({ where: { id: user.id } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(await bcrypt.compare(TEST_PASSWORD, stored.password)).toBe(true);
    });
    const detail = await test.step(`Gửi GET /api/users/${user.id}`, async () => adminRequest.get(`/api/users/${user.id}`));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(detail.status()).toBe(200);
      expect(await detail.json()).toEqual({ id: user.id, fullname: payload.fullname, email: payload.email, phone: payload.phone });
    });
    const update = { fullname: "Updated Customer", email: payload.email, phone: "0987654321" };
    const updated = await test.step(`Gửi PUT /api/users/${user.id}`, async () => adminRequest.put(`/api/users/${user.id}`, { data: update }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(updated.status()).toBe(200);
      expect(await updated.json()).toMatchObject(update);
    });
    await test.step(`Gửi DELETE /api/users/${user.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/users/${user.id}`)).status()).toBe(200);
    });
    await test.step(`Gửi GET /api/users/${user.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.get(`/api/users/${user.id}`)).status()).toBe(404);
    });
  });
  test("Role filters return only the requested accounts and never passwords", async ({ adminRequest, user, admin }) => {
    for (const account of [user, admin]) {
      const response = await test.step(`Gửi GET /api/users?role=${account.role}`, async () => adminRequest.get(`/api/users?role=${account.role}`));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(200);
      });
      const users: {
        id: number;
        password?: string;
      }[] = await response.json();
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(users.some((row) => row.id === account.id)).toBe(true);
        expect(users.some((row) => row.id === (account.role === "USER" ? admin.id : user.id))).toBe(false);
        expect(users.every((row) => !("password" in row))).toBe(true);
      });
    }
    await test.step("Gửi GET /api/users?role=OWNER và kiểm tra phản hồi", async () => {
      expect((await adminRequest.get("/api/users?role=OWNER")).status()).toBe(400);
    });
  });
  for (const method of profileMethods) {
    test(`${method} permits self update and ignores role/password injection`, async ({ userRequest, user, data }) => {
      const response = await test.step(`Gửi yêu cầu HTTP /api/users/${user.id}`, async () => userRequest.fetch(`/api/users/${user.id}`, { method, data: { fullname: " Updated Customer ", email: ` ${user.email} `, phone: " 0987654321 ", role: "ADMIN", isActive: false, password: "Injected123" } }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({ fullname: "Updated Customer", email: user.email, phone: "0987654321" });
      });
      const stored = await test.step("Đọc người dùng trong database", async () => data.db.user.findUniqueOrThrow({ where: { id: user.id } }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(stored).toMatchObject({ role: "USER", isActive: true, password: user.password });
      });
    });
    test(`${method} cannot change another customer's profile`, async ({ userRequest, otherUser, data }) => {
      const response = await test.step(`Gửi yêu cầu HTTP /api/users/${otherUser.id}`, async () => userRequest.fetch(`/api/users/${otherUser.id}`, { method, data: { fullname: "Intruder", email: otherUser.email, phone: "0901234567" } }));
      await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
        expect(response.status()).toBe(403);
      });
      await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
        expect((await data.db.user.findUniqueOrThrow({ where: { id: otherUser.id } })).fullname).toBe(otherUser.fullname);
      });
    });
    test(`${method} rejects duplicate email and invalid profile`, async ({ adminRequest, user, admin }) => {
      await test.step(`Gửi yêu cầu HTTP /api/users/${user.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.fetch(`/api/users/${user.id}`, { method, data: { fullname: "Test Customer", email: admin.email, phone: user.phone } })).status()).toBe(409);
      });
      await test.step(`Gửi yêu cầu HTTP /api/users/${user.id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.fetch(`/api/users/${user.id}`, { method, data: { fullname: " ", email: user.email, phone: "abc" } })).status()).toBe(400);
      });
    });
  }
  test("Duplicate email, invalid role, and invalid creation data are rejected", async ({ adminRequest, user, data }) => {
    const payload = { fullname: "Test Customer", email: user.email, password: TEST_PASSWORD, phone: user.phone, role: "USER" };
    await test.step("Gửi POST /api/users và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/users", { data: payload })).status()).toBe(400);
    });
    await test.step("Gửi POST /api/users và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/users", { data: { ...payload, email: data.email(), role: "OWNER" } })).status()).toBe(400);
    });
    await test.step("Gửi POST /api/users và kiểm tra phản hồi", async () => {
      expect((await adminRequest.post("/api/users", { data: {} })).status()).toBe(400);
    });
  });
  test("A user referenced by an order cannot be deleted", async ({ adminRequest, user, data }) => {
    await test.step("Chuẩn bị đơn hàng kiểm thử", async () => {
      await data.createOrder(user.id);
    });
    await test.step(`Gửi DELETE /api/users/${user.id} và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.delete(`/api/users/${user.id}`)).status()).toBe(400);
    });
    await test.step("Kiểm tra dữ liệu và tính nhất quán trong database", async () => {
      expect(await data.db.user.findUnique({ where: { id: user.id } })).not.toBeNull();
    });
  });
  for (const id of userIdCases) {
    test(`Handles user ID ${id} for read/update/delete/password`, async ({ adminRequest, data }) => {
      const status = id === String(MISSING_ID) ? 404 : 400;
      await test.step(`Gửi GET /api/users/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.get(`/api/users/${id}`)).status()).toBe(status);
      });
      for (const method of profileMethods) {
        await test.step(`Gửi yêu cầu HTTP /api/users/${id} và kiểm tra phản hồi`, async () => {
          expect((await adminRequest.fetch(`/api/users/${id}`, { method, data: { fullname: "Test Customer", email: data.email(), phone: "0901234567" } })).status()).toBe(status);
        });
      }
      await test.step(`Gửi DELETE /api/users/${id} và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.delete(`/api/users/${id}`)).status()).toBe(status);
      });
      await test.step(`Gửi PATCH /api/users/${id}/password và kiểm tra phản hồi`, async () => {
        expect((await adminRequest.patch(`/api/users/${id}/password`, { data: { newPassword: "NewTestPass123" } })).status()).toBe(status);
      });
    });
  }
});
test.describe("Password changes", () => {
  test("A customer can change their password; old credentials stop working", async ({ userRequest, user, request, data }) => {
    const newPassword = "NewTestPass123";
    const response = await test.step(`Gửi PATCH /api/users/${user.id}/password`, async () => userRequest.patch(`/api/users/${user.id}/password`, { data: { currentPassword: TEST_PASSWORD, newPassword } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(response.status()).toBe(200);
    });
    const stored = await test.step("Đọc người dùng trong database", async () => data.db.user.findUniqueOrThrow({ where: { id: user.id } }));
    await test.step("Kiểm tra kết quả và dữ liệu trả về", async () => {
      expect(await bcrypt.compare(newPassword, stored.password)).toBe(true);
    });
    await test.step("Gửi POST /api/login và kiểm tra phản hồi", async () => {
      expect((await request.post("/api/login", { data: { email: user.email, password: TEST_PASSWORD } })).status()).toBe(401);
    });
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await login(request, { ...user, plainPassword: newPassword });
    });
  });
  for (const currentPassword of invalidCurrentPasswords) {
    test(`Rejects missing/incorrect current password: ${JSON.stringify(currentPassword)}`, async ({ userRequest, user, data }) => {
      await test.step(`Gửi PATCH /api/users/${user.id}/password và kiểm tra phản hồi`, async () => {
        expect((await userRequest.patch(`/api/users/${user.id}/password`, { data: { currentPassword, newPassword: "NewTestPass123" } })).status()).toBe(400);
      });
      await test.step("Kiểm tra mật khẩu đã lưu đúng quy tắc", async () => {
        expect((await data.db.user.findUniqueOrThrow({ where: { id: user.id } })).password).toBe(user.password);
      });
    });
  }
  for (const newPassword of invalidNewPasswords) {
    test(`Rejects an invalid or unchanged new password: ${JSON.stringify(newPassword)}`, async ({ userRequest, user, data }) => {
      await test.step(`Gửi PATCH /api/users/${user.id}/password và kiểm tra phản hồi`, async () => {
        expect((await userRequest.patch(`/api/users/${user.id}/password`, { data: { currentPassword: TEST_PASSWORD, newPassword } })).status()).toBe(400);
      });
      await test.step("Kiểm tra mật khẩu đã lưu đúng quy tắc", async () => {
        expect((await data.db.user.findUniqueOrThrow({ where: { id: user.id } })).password).toBe(user.password);
      });
    });
  }
  test("Customer cannot reset another account's password", async ({ userRequest, otherUser }) => {
    await test.step(`Gửi PATCH /api/users/${otherUser.id}/password và kiểm tra phản hồi`, async () => {
      expect((await userRequest.patch(`/api/users/${otherUser.id}/password`, { data: { newPassword: "NewTestPass123" } })).status()).toBe(403);
    });
  });
  test("Admin can reset a customer, but cannot reset another admin", async ({ adminRequest, user, request, data }) => {
    const peer = await test.step("Chuẩn bị tài khoản kiểm thử", async () => data.createUser("ADMIN"));
    await test.step(`Gửi PATCH /api/users/${user.id}/password và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.patch(`/api/users/${user.id}/password`, { data: { newPassword: "ResetTestPass123" } })).status()).toBe(200);
    });
    await test.step("Đăng nhập bằng tài khoản kiểm thử", async () => {
      await login(request, { ...user, plainPassword: "ResetTestPass123" });
    });
    await test.step(`Gửi PATCH /api/users/${peer.id}/password và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.patch(`/api/users/${peer.id}/password`, { data: { newPassword: "ResetTestPass123" } })).status()).toBe(403);
    });
    await test.step("Kiểm tra mật khẩu đã lưu đúng quy tắc", async () => {
      expect((await data.db.user.findUniqueOrThrow({ where: { id: peer.id } })).password).toBe(peer.password);
    });
  });
  test("Admin must supply the current password when changing their own password", async ({ adminRequest, admin }) => {
    await test.step(`Gửi PATCH /api/users/${admin.id}/password và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.patch(`/api/users/${admin.id}/password`, { data: { newPassword: "NewTestPass123" } })).status()).toBe(400);
    });
    await test.step(`Gửi PATCH /api/users/${admin.id}/password và kiểm tra phản hồi`, async () => {
      expect((await adminRequest.patch(`/api/users/${admin.id}/password`, { data: { currentPassword: TEST_PASSWORD, newPassword: "NewTestPass123" } })).status()).toBe(200);
    });
  });
});
