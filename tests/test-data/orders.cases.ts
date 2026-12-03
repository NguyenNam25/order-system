import { MISSING_ID } from "./common";

export const statuses = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED", "RETURN_REQUESTED", "RETURN_APPROVED", "RETURN_REJECTED"] as const;

export type Status = typeof statuses[number];

export const adminTransitions: Record<Status, readonly Status[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["SHIPPING"], SHIPPING: ["COMPLETED"],
  COMPLETED: ["RETURN_REQUESTED"], CANCELLED: [], RETURN_REQUESTED: ["RETURN_APPROVED", "RETURN_REJECTED"],
  RETURN_APPROVED: [], RETURN_REJECTED: [],
};

export const userTransitions: Record<Status, readonly Status[]> = {
  PENDING: ["CANCELLED"], CONFIRMED: [], SHIPPING: ["COMPLETED"], COMPLETED: ["RETURN_REQUESTED"],
  CANCELLED: [], RETURN_REQUESTED: [], RETURN_APPROVED: [], RETURN_REJECTED: [],
};

export const roles = ["ADMIN", "USER"] as const;

export const orderIdCases = ["abc", "0", "-1", "1.5", String(MISSING_ID)];

export const invalidStatusBodies = [{}, { status: "INVALID" }, { status: 1 }, { status: "CANCELLED", cancelNote: 1 }, { status: "RETURN_REQUESTED", returnNote: null }, { status: "RETURN_REJECTED", returnRejectNote: [] }, { status: "RETURN_APPROVED" }, { status: "RETURN_APPROVED", returnMethod: "CASH" }];

export const returnMethods = ["REFUND", "EXCHANGE"];
