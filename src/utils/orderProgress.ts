import type { OrderStatus, PaymentMethod, PaymentStatus } from "../types/api";

interface ProgressInput {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
}

export type StepState = "done" | "current" | "upcoming" | "stopped";

export interface ProgressStep {
  key: string;
  label: string;
  detail: string;
  at: string | null;
  state: StepState;
}

const AFTER_CONFIRMED: OrderStatus[] = ["PROCESSING", "SHIPPED", "DELIVERED"];
const AFTER_SHIPPED: OrderStatus[] = ["SHIPPED", "DELIVERED"];

/** "Dec 23, 2026, 4:05 PM" in the visitor's locale. */
export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/**
 * The four stages of an order (placed, confirmed, on the way, delivered) for a timeline.
 * A cancelled order keeps the stages it reached and ends with a stopped "Cancelled" step.
 */
export function orderProgress(order: ProgressInput): ProgressStep[] {
  const cash = order.paymentMethod === "COD";
  const confirmed = AFTER_CONFIRMED.includes(order.status) || (!cash && order.paymentStatus !== "UNPAID" && !!order.paidAt);
  const steps = [
    { key: "placed", label: "Order placed", detail: "We received your order", at: order.createdAt, reached: true },
    cash
      ? { key: "confirmed", label: "Confirmed", detail: "Pay in cash on delivery", at: confirmed ? order.createdAt : null, reached: confirmed }
      : { key: "confirmed", label: "Payment confirmed", detail: "Paid online by card", at: order.paidAt, reached: confirmed },
    { key: "shipped", label: "On the way", detail: "Your car has left our yard", at: order.shippedAt, reached: AFTER_SHIPPED.includes(order.status) },
    {
      key: "delivered",
      label: "Delivered",
      detail: cash ? "Handed over and cash collected" : "Handed over to you",
      at: order.deliveredAt,
      reached: order.status === "DELIVERED",
    },
  ];

  if (order.status === "CANCELLED") {
    const refunded = order.paymentStatus === "REFUNDED" || order.paymentStatus === "PARTIALLY_REFUNDED";
    const expired = order.paymentStatus === "EXPIRED" || order.paymentStatus === "FAILED";
    return [
      ...steps.filter((step) => step.reached).map(({ key, label, detail, at }) => ({ key, label, detail, at, state: "done" as const })),
      {
        key: "cancelled",
        label: refunded ? "Cancelled and refunded" : expired ? "Payment time ran out" : "Cancelled",
        detail: refunded ? "The money goes back to your card" : "The order was closed and the cars released",
        at: order.cancelledAt,
        state: "stopped",
      },
    ];
  }

  const current = steps.findIndex((step) => !step.reached);
  return steps.map(({ key, label, detail, at, reached }, index) => ({
    key,
    label,
    detail,
    at,
    state: reached ? "done" : index === current ? "current" : "upcoming",
  }));
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Awaiting payment",
  PROCESSING: "Confirmed",
  SHIPPED: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** A short status for a chip, with its colour. */
export function orderStatusChip(order: Pick<ProgressInput, "status" | "paymentStatus">): { label: string; tone: "brand" | "success" | "danger" } {
  if (order.status === "CANCELLED") {
    const refunded = order.paymentStatus === "REFUNDED" || order.paymentStatus === "PARTIALLY_REFUNDED";
    return { label: refunded ? "Refunded" : STATUS_LABEL.CANCELLED, tone: "danger" };
  }
  return { label: STATUS_LABEL[order.status], tone: order.status === "DELIVERED" ? "success" : "brand" };
}
