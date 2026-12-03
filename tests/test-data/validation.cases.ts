export const validRegistration = { fullname: "Nguyễn Văn An", email: "an@example.com", phone: "0901234567", password: "Secure123" };
export const invalidUserFields = [
  ["fullname", ""], ["fullname", "User 123"], ["email", "invalid"], ["email", "a@@b.com"],
  ["email", "a b@example.com"], ["phone", "123"], ["phone", "1901234567"], ["phone", "090abcdefg"],
] as const;
export const validRoles = ["USER", "ADMIN"] as const;
export const acceptedPasswords = ["Abc123", "lettersOnly", "Secure_123!"];
export const rejectedPasswords = ["", "Ab123", "123456789", "Abc 123", "Abc\t123", "Abc\n123", null, 123456];
export const mismatchedPasswords = { currentPassword: "OldPass123", newPassword: "NewPass123", confirmPassword: "Different123" };
export const invalidCategoryFormNames = ["", "A", null, 12];
export const validProductForm = { name: "Test Product", price: 1000, categoryId: 1, quantity: 2, description: "Test" };
export const invalidProductFormPrices = [999, -1, "1000", null];
export const invalidObjectBodies = ["{", "null", "[]", '"text"', "1", "true", ""];
