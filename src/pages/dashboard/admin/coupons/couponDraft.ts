import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";
import type { CouponInput } from "../../../../redux/fetchers/admin/couponApi";
import type { Coupon, CouponState, CouponType } from "../../../../types/api";

/** The coupon form keeps every field as text, the way inputs give it. */
export interface CouponDraft {
  id?: string;
  code: string;
  description: string;
  type: CouponType;
  percentOff: string;
  amountOffUsd: string;
  amountOffBdt: string;
  maxDiscountUsd: string;
  maxDiscountBdt: string;
  minOrderUsd: string;
  minOrderBdt: string;
  scope: "ORDER" | "PRODUCT";
  productId: string;
  productName: string;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
  perUserLimit: string;
  active: boolean;
}

/** ISO date to the value of <input type="datetime-local">, in the admin's own time zone. */
export const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const inDays = (days: number) => toLocalInput(new Date(Date.now() + days * 86400000).toISOString());
const text = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));

export function newCouponDraft(): CouponDraft {
  return {
    code: "", description: "", type: "PERCENT", percentOff: "10", amountOffUsd: "", amountOffBdt: "", maxDiscountUsd: "", maxDiscountBdt: "",
    minOrderUsd: "", minOrderBdt: "", scope: "ORDER", productId: "", productName: "", startsAt: inDays(0), endsAt: inDays(30),
    usageLimit: "", perUserLimit: "1", active: true,
  };
}

export function draftFromCoupon(coupon: Coupon): CouponDraft {
  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description ?? "",
    type: coupon.type,
    percentOff: text(coupon.percentOff),
    amountOffUsd: text(coupon.amountOff?.USD),
    amountOffBdt: text(coupon.amountOff?.BDT),
    maxDiscountUsd: text(coupon.maxDiscount?.USD),
    maxDiscountBdt: text(coupon.maxDiscount?.BDT),
    minOrderUsd: text(coupon.minOrder?.USD),
    minOrderBdt: text(coupon.minOrder?.BDT),
    scope: coupon.product ? "PRODUCT" : "ORDER",
    productId: coupon.product?.id ?? "",
    productName: coupon.product?.name ?? "",
    startsAt: toLocalInput(coupon.startsAt),
    endsAt: toLocalInput(coupon.endsAt),
    usageLimit: text(coupon.usageLimit),
    perUserLimit: text(coupon.perUserLimit),
    active: coupon.active,
  };
}

const num = (value: string) => (value.trim() === "" ? null : Number(value));

/** The request body. Empty optional fields mean "no limit"; the API checks every rule again. */
export function draftToInput(draft: CouponDraft): CouponInput {
  const percent = draft.type === "PERCENT";
  return {
    code: draft.code.trim().toUpperCase(),
    description: draft.description.trim() || undefined,
    type: draft.type,
    ...(percent
      ? { percentOff: Number(draft.percentOff), maxDiscountUsd: num(draft.maxDiscountUsd), maxDiscountBdt: num(draft.maxDiscountBdt) }
      : { amountOffUsd: Number(draft.amountOffUsd), amountOffBdt: Number(draft.amountOffBdt) }),
    minOrderUsd: num(draft.minOrderUsd),
    minOrderBdt: num(draft.minOrderBdt),
    productId: draft.scope === "PRODUCT" ? draft.productId || null : null,
    startsAt: draft.startsAt ? new Date(draft.startsAt).toISOString() : undefined,
    endsAt: new Date(draft.endsAt).toISOString(),
    usageLimit: num(draft.usageLimit),
    perUserLimit: num(draft.perUserLimit),
    active: draft.active,
  };
}

/** A readable code such as "AUTO-7KQ2MX". */
export const generateCouponCode = () => `AUTO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export function describeDiscount(coupon: Coupon) {
  if (coupon.type === "PERCENT") {
    const cap = coupon.maxDiscount?.USD ? ` · up to ${formatMoney(coupon.maxDiscount.USD, "USD")}` : "";
    return { main: `${coupon.percentOff}% off`, note: cap.replace(/^ · /, "") };
  }
  return { main: `${formatMoney(coupon.amountOff?.USD ?? 0, "USD")} off`, note: formatMoney(coupon.amountOff?.BDT ?? 0, "BDT") };
}

export const COUPON_STATE: Record<CouponState, { label: string; tone: string }> = {
  ACTIVE: { label: "Active", tone: "active" },
  SCHEDULED: { label: "Scheduled", tone: "processing" },
  EXPIRED: { label: "Expired", tone: "expired" },
  USED_UP: { label: "Used up", tone: "cancelled" },
  INACTIVE: { label: "Inactive", tone: "pending" },
};
