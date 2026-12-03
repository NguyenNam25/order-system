import "dotenv/config";
import { test as base } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { TestData } from "./dataFactory";

export const test = base.extend<{ data: TestData }, { db: PrismaClient }>({
  db: [async ({}, use) => {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for project tests");
    const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    try { await db.$connect(); await use(db); }
    finally { await db.$disconnect(); }
  }, { scope: "worker" }],
  data: async ({ db }, use) => {
    const data = new TestData(db);
    try { await use(data); } finally { await data.cleanup(); }
  },
});
