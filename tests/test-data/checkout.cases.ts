import { MISSING_ID } from "./common";

export const shipping = { receiverName: "Test Customer", phone: "0901234567", address: "Test address", note: "Leave at reception" };

export const orderStatusFilters = ["PENDING", "PENDING,CANCELLED"];

export const invalidInputs = [
    { name: "blank receiver", patch: { receiverName: " " } },
    { name: "blank phone", patch: { phone: " " } },
    { name: "blank address", patch: { address: " " } },
    { name: "non-string note", patch: { note: 123 } },
    { name: "empty selection", patch: { itemIds: [] } },
    { name: "non-array selection", patch: { itemIds: "1" } },
    { name: "fractional item ID", patch: { itemIds: [1.5] } },
    { name: "string item ID", patch: { itemIds: ["1"] } },
    { name: "zero item ID", patch: { itemIds: [0] } },
    { name: "negative item ID", patch: { itemIds: [-1] } },
    { name: "missing item", patch: { itemIds: [MISSING_ID] } },
  ];
