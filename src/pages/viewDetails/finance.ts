/** Loan terms offered by the payment estimate, in months. */
export const LOAN_TERMS = [24, 36, 48, 60, 72] as const;

export const DEFAULT_APR = 9;
export const DEFAULT_DOWN_PERCENT = 20;

/**
 * Monthly payment of an amortised loan (the standard annuity formula). With a 0% rate the
 * amount is simply split evenly across the months.
 */
export function monthlyPayment(principal: number, aprPercent: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const rate = aprPercent / 100 / 12;
  if (rate === 0) return principal / months;
  return (principal * rate) / (1 - (1 + rate) ** -months);
}

/** "2d 4h", "3h 12m" or "12m": how long a deal still runs. */
export function timeLeft(endsAt: string, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}
