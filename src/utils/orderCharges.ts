import { formatMoney } from "../redux/fetchers/currency/currencySlice";
import type { Currency } from "../types/api";

interface Charges {
  currency: Currency;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  couponCode?: string | null;
}

/** The lines between the items and the total: subtotal, coupon discount and delivery. */
export function chargeRows({ currency, subtotal, discount, deliveryFee, couponCode }: Charges) {
  return [
    { key: "subtotal", label: "Subtotal", value: formatMoney(subtotal, currency) },
    ...(discount > 0 ? [{ key: "discount", label: couponCode ? `Discount (${couponCode})` : "Discount", value: `-${formatMoney(discount, currency)}` }] : []),
    { key: "delivery", label: "Delivery", value: deliveryFee > 0 ? formatMoney(deliveryFee, currency) : "Free" },
  ];
}

export const PAYMENT_METHOD_LABEL = { STRIPE: "Card (Stripe)", COD: "Cash on delivery" } as const;
