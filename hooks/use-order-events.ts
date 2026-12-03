"use client";

import { useEffect } from "react";
import { useQueryClient, type QueryFilters } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ADMIN_ORDERS_CHANGED_EVENT,
  type AdminOrdersChangedEvent,
} from "@/interfaces/order";

export function useOrderEvents(audience: "customer" | "admin" = "customer") {
  const queryClient = useQueryClient();

  useEffect(() => {
    const eventSource = new EventSource("/api/events");
    const closeConnection = () => eventSource.close();

    eventSource.onerror = () => {
      console.log("SSE connection error");
    };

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

      eventSource.onopen = () => void refreshAdminOrders();
      eventSource.addEventListener(ADMIN_ORDERS_CHANGED_EVENT, (event) => {
        const { statuses } = JSON.parse(event.data) as AdminOrdersChangedEvent;
        void refreshAdminOrders(statuses);
      });

      return closeConnection;
    }

    eventSource.onopen = () => {
      console.log("SSE connected");

      // Đồng bộ dữ liệu khi kết nối hoặc reconnect
      queryClient.invalidateQueries({
        queryKey: ["orders"],
      });
    };

    eventSource.addEventListener(
      "order.updated",
      (event) => {
        const data = JSON.parse(event.data) as { updatedByOwner?: boolean };

        console.log("Order updated:", data);

        if (!data.updatedByOwner) {
          toast.success("Trạng thái đơn hàng đã được cập nhật");
        }

        queryClient.invalidateQueries({
          queryKey: ["orders"],
        });
      }
    );

    return closeConnection;
  }, [audience, queryClient]);
}
