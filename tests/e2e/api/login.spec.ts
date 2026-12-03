import { roles, invalidInputMessage, invalidCredentialsMessage, invalidInputs, invalidLoginJsonBodies } from "@/tests/test-data/login.cases";
import type { APIRequestContext, APIResponse } from "@playwright/test";
import type { Account } from "@/tests/fixtures/dataFactory";
import { test, expect } from "@/tests/fixtures/test";
async function expectRejectedLogin(request: APIRequestContext, response: APIResponse, status: number, message: string) {
  expect(response.status()).toBe(status);
  expect(await response.json()).toEqual({ message });
  expect(response.headers()["set-cookie"]).toBeUndefined();
  expect((await request.storageState()).cookies).not.toEqual(expect.arrayContaining([expect.objectContaining({ name: "token" })]));
  const meResponse = await request.get("/api/me");
  expect(meResponse.status()).toBe(401);
}
test.describe("POST /api/login", () => {
  for (const role of roles) {
    test.describe(`Tài khoản ${role}`, () => {
      let account: Account;

      test.beforeEach(`Tạo tài khoản ${role} trước mỗi ca`, async ({ data }) => {
        account = await test.step(`Chuẩn bị tài khoản ${role}`, () => data.createUser(role));
      });

      test(`Login succeeds for ${role}`, async ({ request }) => {
        const response = await test.step("Gửi POST /api/login", () => request.post("/api/login", {
          data: { email: account.email, password: account.plainPassword },
        }));

        const user = await test.step("Kiểm tra phản hồi 200 và thông tin tài khoản", async () => {
          expect(response.status()).toBe(200);
          const body = await response.json();
          expect(body).toEqual({
            user: { id: account.id, fullname: account.fullname, email: account.email, role },
          });
          return body.user;
        });

        await test.step("Kiểm tra cookie phiên", async () => {
          const { cookies } = await request.storageState();
          expect(cookies).toEqual(expect.arrayContaining([
            expect.objectContaining({
              name: "token",
              value: expect.stringMatching(/\S+/),
              httpOnly: true,
              sameSite: "Lax",
              path: "/",
            }),
          ]));
        });

        await test.step("Dùng cookie phiên để gọi GET /api/me", async () => {
          const meResponse = await request.get("/api/me");
          expect(meResponse.status()).toBe(200);
          expect(await meResponse.json()).toMatchObject({ user });
        });
      });

      test(`Login trims surrounding email whitespace for ${role}`, async ({ request }) => {
        const response = await test.step("Gửi POST /api/login với khoảng trắng quanh email", () => request.post("/api/login", {
          data: { email: `  ${account.email}  `, password: account.plainPassword },
        }));

        await test.step("Kiểm tra API nhận đúng email đã bỏ khoảng trắng", async () => {
          expect(response.status()).toBe(200);
          expect(await response.json()).toMatchObject({ user: { email: account.email, role } });
        });
      });

      test(`Wrong password is rejected for ${role}`, async ({ request }) => {
        const response = await test.step("Gửi POST /api/login với mật khẩu sai", () => request.post("/api/login", {
          data: { email: account.email, password: `wrong-password-${crypto.randomUUID()}` },
        }));

        await test.step("Kiểm tra API trả 401 và phiên chưa được tạo", async () => {
          await expectRejectedLogin(request, response, 401, invalidCredentialsMessage);
        });
      });
    });
  }
  test("An unknown email is rejected", async ({ request }) => {
    const response = await test.step("Gửi POST /api/login", async () => request.post("/api/login", {
      data: {
        email: `login-test-${crypto.randomUUID()}@example.invalid`,
        password: "LoginApiTest123",
      },
    }));
    await test.step("Kiểm tra lỗi đăng nhập và xác nhận không có phiên", async () => {
      await expectRejectedLogin(request, response, 401, invalidCredentialsMessage);
    });
  });
  // The API currently treats a malformed email as unknown credentials (401).
  // The browser's type="email" validation does not run for API requests.
  test("An email without @ is rejected", async ({ request }) => {
    const response = await test.step("Gửi POST /api/login", async () => request.post("/api/login", {
      data: { email: "admin.gmail.com", password: "LoginApiTest123" },
    }));
    await test.step("Kiểm tra lỗi đăng nhập và xác nhận không có phiên", async () => {
      await expectRejectedLogin(request, response, 401, invalidCredentialsMessage);
    });
  });
  for (const input of invalidInputs) {
    test(`Invalid input: ${input.name}`, async ({ request }) => {
      const response = await test.step("Gửi POST /api/login", async () => request.post("/api/login", { data: input.data }));
      await test.step("Kiểm tra lỗi đăng nhập và xác nhận không có phiên", async () => {
        await expectRejectedLogin(request, response, 400, invalidInputMessage);
      });
    });
  }
  for (const input of invalidLoginJsonBodies) {
    test(`Invalid JSON: ${input.name}`, async ({ request }) => {
      const response = await test.step("Gửi POST /api/login", async () => request.post("/api/login", {
        headers: { "content-type": "application/json" },
        data: input.body,
      }));
      await test.step("Kiểm tra lỗi đăng nhập và xác nhận không có phiên", async () => {
        await expectRejectedLogin(request, response, 400, invalidInputMessage);
      });
    });
  }
});
