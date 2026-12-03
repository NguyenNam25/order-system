import { MISSING_ID, TEST_PASSWORD } from "./common";

export const profileMethods = ["PUT", "PATCH"];

export const userIdCases = ["abc", "0", "-1", "1.5", String(MISSING_ID)];

export const invalidCurrentPasswords = [undefined, "", "WrongPassword123"];

export const invalidNewPasswords = ["Short", "12345678", "Has space123", TEST_PASSWORD, null];
