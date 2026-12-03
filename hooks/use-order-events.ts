"use client";

import { useEffect } from "react";
import { useQueryClient, type QueryFilters } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/AuthContext";
import { subscribeOrderEvents } from "@/lib/order-event-connection";
import {
  ADMIN_ORDERS_CHANGED_EVENT,
  type AdminOrdersChangedEvent,
} from "@/interfaces/order";

export function useOrderEvents(audience: "customer" | "admin" = "customer") {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const accountKey = currentUser ? `${currentUser.id}:${currentUser.role}` : null;

  useEffect(() => {
    if (!accountKey) return;

    if (audience === "admin") {
      const refreshAdminOrders = async (
        affectedStatuses?: AdminOrdersChangedEvent["statuses"],
      ) => {
        const filters: QueryFilters = {
          queryKey: ["orders"],
          predicate: ({ queryKey: [, statuses] }) =>
            Array.isArray(statuses) &&
            (affectedStatuses === undefined ||
              statuses.length === 0 ||
              statuses.some((status) => affectedStatuses.includes(status))),
        };

        // Restart requests that may have read the order before it changed.
        await queryClient.cancelQueries({ ...filters, type: "active" });
        await queryClient.invalidateQueries(filters);
      };

      return subscribeOrderEvents(accountKey, (type, payload) => {
        if (type === "open") {
          void refreshAdminOrders();
        } else if (type === ADMIN_ORDERS_CHANGED_EVENT) {
          const { statuses } = JSON.parse(payload) as AdminOrdersChangedEvent;
          void refreshAdminOrders(statuses);
        }
      });
    }

    return subscribeOrderEvents(accountKey, (type, payload) => {
      if (type === ADMIN_ORDERS_CHANGED_EVENT) return;
      if (type === "order.updated") {
        const { updatedByOwner } = JSON.parse(payload) as { updatedByOwner?: boolean };
        if (!updatedByOwner) {
          toast.success("Trạng thái đơn hàng đã được cập nhật");
        }
      }
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    });
  }, [audience, accountKey, queryClient]);
}
