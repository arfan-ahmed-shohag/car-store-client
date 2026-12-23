import type { OrderStatus, PaymentStatus } from "../../types/api";
import { orderStatusChip } from "../../utils/orderProgress";
import "./OrderTracking.css";

export default function OrderChip({ order }: { order: { status: OrderStatus; paymentStatus: PaymentStatus } }) {
  const chip = orderStatusChip(order);
  return <span className={chip.tone === "brand" ? "order-chip" : `order-chip order-chip--${chip.tone}`}>{chip.label}</span>;
}
