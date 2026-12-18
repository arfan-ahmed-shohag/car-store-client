import { useId, useState } from "react";
import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";
import type { Currency, DashboardOverview } from "../../../../types/api";

const shortDate = (value: string) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Compact axis label, e.g. $12k or ৳1.2M. */
function axisLabel(value: number, currency: Currency) {
  const symbol = currency === "USD" ? "$" : "৳";
  if (value >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${symbol}${Math.round(value / 1_000)}k`;
  return `${symbol}${Math.round(value)}`;
}

function niceTop(max: number) {
  if (max <= 0) return 4;
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const factor = [1, 2, 2.5, 5, 10].find((value) => value * magnitude >= rough) ?? 10;
  return factor * magnitude * 4;
}

export default function RevenueChart({ series, currency, rangeLabel }: { series: DashboardOverview["series"]; currency: Currency; rangeLabel: string }) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = useId().replace(/:/g, "");
  const values = series.map((point) => (metric === "revenue" ? point[currency] : point.orders));
  const total = values.reduce((sum, value) => sum + value, 0);
  const top = metric === "revenue" ? niceTop(Math.max(0, ...values)) : Math.max(4, Math.ceil(Math.max(0, ...values) / 4) * 4);
  const step = series.length > 1 ? 618 / (series.length - 1) : 0;
  const points = values.map((value, index) => ({ x: series.length > 1 ? 62 + index * step : 371, y: 220 - (value / top) * 178 }));
  const labelEvery = Math.max(1, Math.ceil(series.length / 8));
  const line = points.map((point, index) => {
    if (index === 0) return `M ${point.x},${point.y}`;
    const previous = points[index - 1];
    const mid = (previous.x + point.x) / 2;
    return `C ${mid},${previous.y} ${mid},${point.y} ${point.x},${point.y}`;
  }).join(" ");
  const selected = hovered === null ? null : points[hovered];
  const describe = (index: number) => (metric === "revenue" ? formatMoney(values[index], currency) : `${values[index]} orders`);
  const hitWidth = Math.max(8, step || 60);

  return (
    <section className="admin-panel admin-revenue" aria-labelledby="admin-revenue-title">
      <div className="admin-panel__heading">
        <div><h3 id="admin-revenue-title">Sales overview</h3><p>Paid orders in {currency}, by day.</p></div>
        <div className="admin-segment" aria-label="Chart metric">
          {(["revenue", "orders"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={metric === value} onClick={() => { setMetric(value); setHovered(null); }}>{value === "revenue" ? "Revenue" : "Orders"}</button>
          ))}
        </div>
      </div>
      <div className="admin-revenue__total">
        <strong>{metric === "revenue" ? formatMoney(total, currency) : total}</strong>
        <span><span className="admin-chart-key" />{metric === "revenue" ? "Sales revenue" : "Paid orders"}</span>
      </div>
      <div className="admin-chart" onMouseLeave={() => setHovered(null)}>
        <svg viewBox="0 0 710 260" role="img" aria-label={`${metric === "revenue" ? "Revenue" : "Orders"} chart, ${rangeLabel}.`}>
          <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f57c1f" stopOpacity="0.2" /><stop offset="100%" stopColor="#f57c1f" stopOpacity="0.01" /></linearGradient></defs>
          {[0, 1, 2, 3, 4].map((tick) => (
            <g key={tick}>
              <line x1="62" x2="680" y1={220 - tick * 44.5} y2={220 - tick * 44.5} className="admin-chart__grid" />
              <text x="46" y={224 - tick * 44.5} textAnchor="end">{metric === "revenue" ? axisLabel((top * tick) / 4, currency) : Math.round((top * tick) / 4)}</text>
            </g>
          ))}
          {points.length > 1 && <><path d={`${line} L ${points[points.length - 1].x},220 L 62,220 Z`} fill={`url(#${gradientId})`} /><path d={line} fill="none" stroke="#f57c1f" strokeWidth="3" strokeLinecap="round" /></>}
          {selected && <line x1={selected.x} x2={selected.x} y1="30" y2="220" stroke="#f57c1f" strokeOpacity="0.3" strokeDasharray="4 4" />}
          {points.map((point, index) => (
            <g key={series[index].date}>
              <circle cx={point.x} cy={point.y} r={hovered === index ? 5 : series.length > 20 ? 0 : 3} className="admin-chart__dot" />
              {index % labelEvery === 0 && <text x={point.x} y="247" textAnchor="middle">{shortDate(series[index].date)}</text>}
              <rect x={point.x - hitWidth / 2} y="20" width={hitWidth} height="206" fill="transparent" onMouseEnter={() => setHovered(index)}><title>{shortDate(series[index].date)}: {describe(index)}</title></rect>
            </g>
          ))}
        </svg>
        <p className="admin-chart__caption" aria-live="polite">{hovered === null ? rangeLabel : `${shortDate(series[hovered].date)} · ${describe(hovered)}`}</p>
      </div>
      <details className="admin-chart__data">
        <summary>View chart data</summary>
        <table>
          <caption>{rangeLabel}</caption>
          <thead><tr><th>Date</th><th>{metric === "revenue" ? `Revenue (${currency})` : "Orders"}</th></tr></thead>
          <tbody>{series.map((point, index) => <tr key={point.date}><td>{shortDate(point.date)}</td><td>{describe(index)}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}
