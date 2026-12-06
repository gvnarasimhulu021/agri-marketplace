import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import { ordersApi } from "../../api/orders.api";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { formatDateTime } from "../../lib/format";
import type { Order } from "../../types/order";

export function PayoutReminderButton({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const reminder = useMutation({
    mutationFn: () => ordersApi.farmerRemindAdminOfPayout(order.id),
    onSuccess: (updated) => {
      queryClient.setQueryData(["farmer", "order", updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ["farmer", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
      toast.success("Reminder sent to the admin.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (
    order.paymentMethod !== "RAZORPAY" ||
    order.paymentStatus !== "PAID" ||
    order.payoutStatus !== "PENDING_SETTLEMENT"
  ) {
    return null;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="outline"
        size="sm"
        leftIcon={<BellRing className="h-3.5 w-3.5" aria-hidden />}
        loading={reminder.isPending}
        onClick={() => reminder.mutate()}
      >
        {order.payoutReminderAt ? "Remind admin again" : "Remind admin"}
      </Button>
      {order.payoutReminderAt && (
        <span className="text-[10px] text-stone-400">
          Last reminded {formatDateTime(order.payoutReminderAt)}
        </span>
      )}
    </div>
  );
}
