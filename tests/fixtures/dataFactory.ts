import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcrypt";
import type { PrismaClient, OrderStatus, Role } from "@prisma/client";
import { TEST_PASSWORD, customerProfile, accountNames, defaultProduct, defaultOrder } from "../test-data/common";

export type Account = Awaited<ReturnType<TestData["createUser"]>>;

export class TestData {
  readonly prefix = `pw-${randomUUID()}`;
  private readonly emails = new Set<string>();
  private readonly names = new Set<string>();
  private readonly files = new Set<string>();

  constructor(readonly db: PrismaClient) {}

  email(label = "user") {
    const email = `${this.prefix}-${label}-${this.emails.size}@example.invalid`;
    this.emails.add(email);
    return email;
  }

  name(label: string) {
    const name = `${this.prefix}-${label}-${this.names.size}`;
    this.names.add(name);
    return name;
  }

  async createUser(role: Role = "USER", isActive = true) {
    const user = await this.db.user.create({
      data: {
        fullname: accountNames[role],
        email: this.email(role.toLowerCase()),
        phone: customerProfile.phone,
        password: await bcrypt.hash(TEST_PASSWORD, 4),
        role,
        isActive,
      },
    });
    return { ...user, plainPassword: TEST_PASSWORD };
  }

  createCategory() {
    return this.db.category.create({ data: { name: this.name("category") } });
  }

  async createProduct(options: { quantity?: number; price?: number; categoryId?: number } = {}) {
    const categoryId = options.categoryId ?? (await this.createCategory()).id;
    return this.db.product.create({
      data: {
        name: this.name("product"),
        price: options.price ?? defaultProduct.price,
        quantity: options.quantity ?? defaultProduct.quantity,
        description: defaultProduct.description,
        categoryId,
      },
    });
  }

  async createCartItem(userId: number, productId: number, quantity = 1) {
    const cart = await this.db.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
    return this.db.cartItem.create({ data: { cartId: cart.id, productId, quantity } });
  }

  async createOrder(
    userId: number,
    status: OrderStatus = "PENDING",
    product?: { id: number; price: number },
    quantity = 1,
  ) {
    return this.db.order.create({
      data: {
        userId,
        orderCode: `TEST-${randomUUID()}`,
        ...defaultOrder,
        status,
        total: product ? product.price * quantity : 0,
        ...(product ? { items: { create: { productId: product.id, quantity, priceAtPurchase: product.price } } } : {}),
      },
    });
  }

  trackUpload(imageUrl: string) {
    const prefix = "/api/uploads/products/";
    const filename = imageUrl.slice(prefix.length);
    if (!imageUrl.startsWith(prefix) || !/^[a-f0-9-]+\.(png|jpg|webp)$/.test(filename)) {
      throw new Error("Unexpected test upload path");
    }
    this.files.add(filename);
  }

  async cleanup() {
    // Exact names/emails belong to this test only, including API-created records.
    const users = await this.db.user.findMany({ where: { email: { in: [...this.emails] } }, select: { id: true } });
    const userIds = users.map((user) => user.id);
    await this.db.$transaction(async (tx) => {
      await tx.orderItem.deleteMany({ where: { order: { userId: { in: userIds } } } });
      await tx.order.deleteMany({ where: { userId: { in: userIds } } });
      await tx.cartItem.deleteMany({ where: { cart: { userId: { in: userIds } } } });
      await tx.cart.deleteMany({ where: { userId: { in: userIds } } });
      await tx.user.deleteMany({ where: { id: { in: userIds } } });
      await tx.product.deleteMany({ where: { name: { in: [...this.names] } } });
      await tx.category.deleteMany({ where: { name: { in: [...this.names] } } });
    });
    const uploadDir = path.resolve(process.cwd(), "uploads", "products");
    for (const filename of this.files) {
      const filePath = path.resolve(uploadDir, filename);
      if (path.dirname(filePath) !== uploadDir) throw new Error("Unsafe cleanup path");
      await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  }
}
