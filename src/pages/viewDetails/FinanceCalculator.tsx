import { useId, useState } from "react";
import { Calculator } from "lucide-react";
import { formatMoney } from "../../redux/fetchers/currency/currencySlice";
import type { Currency } from "../../types/api";
import { DEFAULT_APR, DEFAULT_DOWN_PERCENT, LOAN_TERMS, monthlyPayment } from "./finance";

/**
 * A payment estimate for planning with a bank or lender. The store itself takes payment in
 * full at checkout, and the copy says so.
 */
export default function FinanceCalculator({ price, currency }: { price: number; currency: Currency }) {
  const id = useId();
  const [downPercent, setDownPercent] = useState(DEFAULT_DOWN_PERCENT);
  const [months, setMonths] = useState<number>(60);
  const [apr, setApr] = useState(DEFAULT_APR);

  const down = Math.round((price * downPercent) / 100);
  const financed = Math.max(0, price - down);
  const monthly = monthlyPayment(financed, apr, months);
  const interest = Math.max(0, monthly * months - financed);
  const money = (value: number) => formatMoney(Math.round(value), currency);

  return (
    <div className="cd-finance">
      <div className="cd-finance__inputs">
        <div className="cd-finance__field">
          <label htmlFor={`${id}-down`}><span>Down payment</span><strong>{money(down)} <small>({downPercent}%)</small></strong></label>
          <input id={`${id}-down`} type="range" min={0} max={80} step={5} value={downPercent} onChange={(event) => setDownPercent(Number(event.target.value))} />
        </div>
        <fieldset className="cd-finance__field">
          <legend>Loan term</legend>
          <div className="cd-finance__terms">
            {LOAN_TERMS.map((term) => (
              <label key={term} data-selected={term === months}>
                <input type="radio" className="sr-only" name={`${id}-term`} checked={term === months} onChange={() => setMonths(term)} />
                {term} mo
              </label>
            ))}
          </div>
        </fieldset>
        <div className="cd-finance__field">
          <label htmlFor={`${id}-apr`}><span>Interest rate (APR)</span><strong>{apr.toFixed(1)}%</strong></label>
          <input id={`${id}-apr`} type="range" min={0} max={25} step={0.5} value={apr} onChange={(event) => setApr(Number(event.target.value))} />
        </div>
      </div>
      <div className="cd-finance__result" aria-live="polite">
        <Calculator aria-hidden="true" />
        <p className="cd-finance__label">Estimated monthly payment</p>
        <p className="cd-finance__monthly">{money(monthly)}<span>/mo</span></p>
        <dl>
          <div><dt>Car price</dt><dd>{money(price)}</dd></div>
          <div><dt>Down payment</dt><dd>−{money(down)}</dd></div>
          <div><dt>Amount financed</dt><dd>{money(financed)}</dd></div>
          <div><dt>Total interest</dt><dd>{money(interest)}</dd></div>
        </dl>
        <p className="cd-finance__note">An estimate to help you plan with your bank or lender. AutoSphere takes payment in full at checkout and doesn't arrange loans.</p>
      </div>
    </div>
  );
}
