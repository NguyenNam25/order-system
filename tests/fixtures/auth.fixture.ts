import type { APIRequestContext } from "@playwright/test";
import { test as base } from "./data.fixture";
import type { Account } from "./dataFactory";
import { login } from "../utils/auth";

type AuthFixtures = {
  user: Account;
  admin: Account;
  otherUser: Account;
  userRequest: APIRequestContext;
  adminRequest: APIRequestContext;
  signIn: (account: Account) => Promise<void>;
};

export const test = base.extend<AuthFixtures>({
  user: async ({ data }, use) => { await use(await data.createUser()); },
  admin: async ({ data }, use) => { await use(await data.createUser("ADMIN")); },
  otherUser: async ({ data }, use) => { await use(await data.createUser()); },
  userRequest: async ({ playwright, baseURL, user }, use) => {
    const request = await playwright.request.newContext({ baseURL });
    try { await login(request, user); await use(request); } finally { await request.dispose(); }
  },
  adminRequest: async ({ playwright, baseURL, admin }, use) => {
    const request = await playwright.request.newContext({ baseURL });
    try { await login(request, admin); await use(request); } finally { await request.dispose(); }
  },
  signIn: async ({ page }, use) => { await use((account) => login(page.request, account)); },
});
