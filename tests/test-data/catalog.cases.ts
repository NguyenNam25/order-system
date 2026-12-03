import { MISSING_ID } from "./common";

export const invalidCategoryNames = ["", " ", "A", 123, null];

export const resourceIdCases = ["abc", "0", "-1", "1.5", String(MISSING_ID)];

export const invalidInputs = [
    { name: "blank name", patch: { name: " " } },
    { name: "non-string name", patch: { name: 123 } },
    { name: "negative price", patch: { price: -1 } },
    { name: "string price", patch: { price: "1000" } },
    { name: "null price", patch: { price: null } },
    { name: "negative stock", patch: { quantity: -1 } },
    { name: "fractional stock", patch: { quantity: 1.5 } },
    { name: "string stock", patch: { quantity: "2" } },
    { name: "invalid category", patch: { categoryId: 0 } },
    { name: "missing category", patch: { categoryId: MISSING_ID } },
    { name: "non-string description", patch: { description: 123 } },
  ];
