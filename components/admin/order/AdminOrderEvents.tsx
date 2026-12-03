"use client";

import { useOrderEvents } from "@/hooks/use-order-events";

export function AdminOrderEvents() {
  useOrderEvents("admin");
  return null;
}
