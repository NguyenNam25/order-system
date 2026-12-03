"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardList, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Order } from "@/interfaces/order";
import OrderTabs from "@/components/orders/OrderTabs";
import OrderDetail from "@/components/orders/OrderDetail";
import CancelOrderDialog from "@/components/orders/CancelOrderDialog";
import ReturnOrderDialog from "@/components/orders/ReturnOrderDialog";
import useMyOrders from "@/hooks/orders/queries/useMyOrders";
import useUpdateOrderStatus, {
  isOrderStatusConflictError,
} from "@/hooks/orders/mutations/useUpdateOrderStatus";
import { useOrderEvents } from "@/hooks/use-order-events";

export default function Orders() {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [openCancelled, setOpenCancelled] = useState(false);
  const [openReturned, setOpenReturned] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useMyOrders();
  useOrderEvents();

  const handleUpdateOrder = useUpdateOrderStatus();

  const onUpdateOrderSuccess = (status: Order["status"]) => {
    switch (status) {
      case "CANCELLED":
        toast.success("Hủy đơn hàng thành công");
        setOpenCancelled(false);
        setSelectedOrderId(null);
        break;

      case "RETURN_REQUESTED":
        toast.success("Đã gửi yêu cầu hoàn hàng");
        setOpenReturned(false);
        setSelectedOrderId(null);
        break;

      case "COMPLETED":
        toast.success("Đã xác nhận nhận hàng");
        setSelectedOrderId(null);
        break;

      default:
        toast.success("Cập nhật đơn hàng thành công");
        break;
    }
  };

  const updateOrderStatus = async (payload: {
    id: number;
    status: Order["status"];
    data?: {
      cancelNote?: string;
      returnNote?: string;
      returnMethod?: "REFUND" | "EXCHANGE";
      returnRejectNote?: string;
    };
  }): Promise<boolean> => {
    try {
      await handleUpdateOrder.mutateAsync(payload);
      onUpdateOrderSuccess(payload.status);
      return true;
    } catch (error) {
      if (isOrderStatusConflictError(error)) {
        setOpenCancelled(false);
        setOpenReturned(false);
        setSelectedOrderId(null);
      }
      return false;
    }
  };

  const orders = data ?? [];
  const selectedOrder =
    orders.find((order) => order.id === selectedOrderId) ?? null;

  return (
    <main className="min-h-screen bg-[#09090B] px-4 py-6 text-zinc-100 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-[1600px]">
        {/* Tiêu đề */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#FF334F]">
              <ClipboardList className="size-4" />
              <span className="font-medium">SHOPZONE</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Đơn hàng của tôi
            </h1>

            <p className="mt-2 text-sm text-zinc-400">
              Theo dõi trạng thái và quản lý các đơn hàng của bạn.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-fit border-white/10 bg-[#18181B] text-zinc-200 hover:bg-white/6 hover:text-white"
          >
            <RefreshCw
              className={`mr-2 size-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Làm mới
          </Button>
        </div>

        {isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.07] bg-[#18181B]">
            <LoaderCircle className="size-8 animate-spin text-[#FF334F]" />
            <p className="text-sm text-zinc-400">
              Đang tải danh sách đơn hàng...
            </p>
          </div>
        ) : isError ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#18181B] px-5 text-center">
            <ClipboardList className="mb-3 size-10 text-zinc-600" />
            <h2 className="font-semibold">Không thể tải đơn hàng</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Đã xảy ra lỗi khi lấy dữ liệu. Vui lòng thử lại.
            </p>
            <Button
              type="button"
              onClick={() => refetch()}
              className="mt-5 bg-[#FF0033] text-white hover:bg-[#D9002B]"
            >
              Thử lại
            </Button>
          </div>
        ) : (
          <OrderTabs
            orders={orders}
            onSelect={({ id }) => setSelectedOrderId(id)}
          />
        )}

        <OrderDetail
          order={selectedOrder}
          isPending={handleUpdateOrder.isPending}
          onClose={() => setSelectedOrderId(null)}
          onCancel={() => setOpenCancelled(true)}
          onReturn={() => setOpenReturned(true)}
          onCompleted={() => {
            if (!selectedOrder) return;

            updateOrderStatus({
              id: selectedOrder.id,
              status: "COMPLETED",
            });
          }}
        />

        <CancelOrderDialog
          open={openCancelled}
          onOpenChange={(nextOpen) => {
            if (handleUpdateOrder.isPending && !nextOpen) return;
            setOpenCancelled(nextOpen);
          }}
          order={selectedOrder}
          onSubmit={(cancelNote) => {
            if (!selectedOrder) return false;

            return updateOrderStatus({
              id: selectedOrder.id,
              status: "CANCELLED",
              data: { cancelNote },
            });
          }}
          isPending={handleUpdateOrder.isPending}
        />

        <ReturnOrderDialog
          open={openReturned}
          onOpenChange={(nextOpen) => {
            if (handleUpdateOrder.isPending && !nextOpen) return;
            setOpenReturned(nextOpen);
          }}
          order={selectedOrder}
          onSubmit={(returnNote) => {
            if (!selectedOrder) return false;

            return updateOrderStatus({
              id: selectedOrder.id,
              status: "RETURN_REQUESTED",
              data: { returnNote },
            });
          }}
          isPending={handleUpdateOrder.isPending}
        />
      </div>
    </main>
  );
}
