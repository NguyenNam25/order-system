import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  userSchema, userCreateSchema, updateUserSchema, passwordSchema,
  PasswordUpdateSchema, AdminPasswordUpdateSchema,
} from "../../schemas/userSchema";
import { categorySchema } from "../../schemas/categoryShema";
import { productSchema } from "../../schemas/productSchema";

import {
  validRegistration as user, invalidUserFields, validRoles, acceptedPasswords,
  rejectedPasswords, mismatchedPasswords, invalidCategoryFormNames,
  validProductForm as product, invalidProductFormPrices,
} from "../test-data/validation.cases";

describe("User validation", () => {
  test("Accepts Vietnamese names and valid registration data", () => {
    assert.equal(userSchema.safeParse(user).success, true);
  });
  for (const [field, value] of invalidUserFields) {
    test(`Rejects invalid ${field}: ${value}`, () => {
      assert.equal(userSchema.safeParse({ ...user, [field]: value }).success, false);
    });
  }
  for (const role of validRoles) {
    test(`Accepts ${role} in admin user creation`, () => {
      assert.equal(userCreateSchema.safeParse({ ...user, role }).success, true);
    });
  }
  test("Admin creation rejects missing or unknown roles", () => {
    assert.equal(userCreateSchema.safeParse(user).success, false);
    assert.equal(userCreateSchema.safeParse({ ...user, role: "OWNER" }).success, false);
  });
  test("Profile updates strip role and password fields", () => {
    const parsed = updateUserSchema.parse({ ...user, role: "ADMIN", isActive: false });
    assert.deepEqual(parsed, { fullname: user.fullname, email: user.email, phone: user.phone });
  });
});

describe("Shared password policy", () => {
  for (const password of acceptedPasswords) {
    test(`Accepts ${password}`, () => {
      assert.equal(passwordSchema.safeParse(password).success, true);
      assert.equal(userSchema.safeParse({ ...user, password }).success, true);
      assert.equal(AdminPasswordUpdateSchema.safeParse({ newPassword: password, confirmPassword: password }).success, true);
    });
  }
  for (const password of rejectedPasswords) {
    test(`Rejects ${JSON.stringify(password)} across registration and password changes`, () => {
      assert.equal(passwordSchema.safeParse(password).success, false);
      assert.equal(userSchema.safeParse({ ...user, password }).success, false);
      assert.equal(AdminPasswordUpdateSchema.safeParse({ newPassword: password, confirmPassword: password }).success, false);
    });
  }
  test("Customer and admin confirmation passwords must match", () => {
    const input = mismatchedPasswords;
    for (const schema of [PasswordUpdateSchema, AdminPasswordUpdateSchema]) {
      const parsed = schema.safeParse(input);
      assert.equal(parsed.success, false);
      if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => issue.path[0] === "confirmPassword"));
    }
    assert.equal(PasswordUpdateSchema.safeParse({ ...input, confirmPassword: input.newPassword }).success, true);
  });
});

describe("Catalog forms", () => {
  test("A category requires a name with at least two characters", () => {
    assert.equal(categorySchema.safeParse({ name: "PC" }).success, true);
    for (const name of invalidCategoryFormNames) assert.equal(categorySchema.safeParse({ name }).success, false);
  });
  test("Product form requires all fields and a price of at least 1000", () => {
    assert.equal(productSchema.safeParse(product).success, true);
    for (const price of invalidProductFormPrices) assert.equal(productSchema.safeParse({ ...product, price }).success, false);
    assert.equal(productSchema.safeParse({}).success, false);
  });
});
