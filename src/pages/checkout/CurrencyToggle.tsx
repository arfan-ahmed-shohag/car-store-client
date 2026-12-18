import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { selectCurrency, setCurrency } from "../../redux/fetchers/currency/currencySlice";
import type { Currency } from "../../types/api";

const CURRENCIES: Currency[] = ["USD", "BDT"];

export default function CurrencyToggle({ className = "shop-currency", label = "Currency" }: { className?: string; label?: string }) {
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  return (
    <div className={className} role="group" aria-label={label}>
      {CURRENCIES.map((code) => (
        <button key={code} type="button" aria-pressed={currency === code} onClick={() => dispatch(setCurrency(code))}>{code}</button>
      ))}
    </div>
  );
}
