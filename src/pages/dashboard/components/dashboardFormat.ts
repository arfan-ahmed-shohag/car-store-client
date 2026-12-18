import type { OrderStatus, PaymentStatus } from "../../../types/api";

const ORDER_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending", PROCESSING: "Processing", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled",
};
const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  UNPAID: "Unpaid", PAID: "Paid", FAILED: "Failed", EXPIRED: "Expired", REFUNDED: "Refunded", PARTIALLY_REFUNDED: "Partly refunded",
};
export const PAYMENT_TONES: Record<PaymentStatus, string> = {
  UNPAID: "unpaid", PAID: "paid", FAILED: "failed", EXPIRED: "expired", REFUNDED: "refunded", PARTIALLY_REFUNDED: "refunded",
};

export const orderStatusLabel = (status: OrderStatus) => ORDER_LABELS[status] ?? status;
export const paymentStatusLabel = (status: PaymentStatus) => PAYMENT_LABELS[status] ?? status;

export const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—";
