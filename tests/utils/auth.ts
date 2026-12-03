import { expect, type APIRequestContext } from "@playwright/test";
import type { Account } from "../fixtures/dataFactory";

export async function login(request: APIRequestContext, account: Account) {
  const response = await request.post("/api/login", {
    data: { email: account.email, password: account.plainPassword },
  });
  expect(response.status(), "Test account must be able to log in").toBe(200);
}
