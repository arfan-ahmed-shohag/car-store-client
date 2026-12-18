import { useId, useState } from "react";
import { money, revenuePeriods, type RevenuePeriod } from "./adminDemoData";

export default function RevenueChart({ period }: { period: RevenuePeriod }) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = useId().replace(/:/g, "");
  const report = revenuePeriods[period];
  const values = report[metric];
  const top = metric === "revenue"
    ? Math.ceil(Math.max(...values) / 50000) * 50000
    : Math.max(4, Math.ceil(Math.max(...values) / 4) * 4);
  const points = values.map((value, index) => ({ x: 62 + index * 103, y: 220 - (value / top) * 178 }));
  const line = points.map((point, index) => {
    if (index === 0) return `M ${point.x},${point.y}`;
    const previous = points[index - 1];
    const mid = (previous.x + point.x) / 2;
    return `C ${mid},${previous.y} ${mid},${point.y} ${point.x},${point.y}`;
  }).join(" ");
  const selected = hovered === null ? null : points[hovered];

  return <section className="admin-panel admin-revenue" aria-labelledby="admin-revenue-title">
    <div className="admin-panel__heading"><div><h3 id="admin-revenue-title">Sales overview</h3><p>How your store is performing over time.</p></div><div className="admin-segment" aria-label="Chart metric">{(["revenue", "orders"] as const).map((value) => <button key={value} type="button" aria-pressed={metric === value} onClick={() => { setMetric(value); setHovered(null); }}>{value === "revenue" ? "Revenue" : "Orders"}</button>)}</div></div>
    <div className="admin-revenue__total"><strong>{metric === "revenue" ? money(values.reduce((sum, value) => sum + value, 0)) : values.reduce((sum, value) => sum + value, 0)}</strong><span><span className="admin-chart-key" />{metric === "revenue" ? "Sales revenue" : "Orders placed"}</span></div>
    <div className="admin-chart" onMouseLeave={() => setHovered(null)}>
      <svg viewBox="0 0 710 260" role="img" aria-label={`${metric === "revenue" ? "Revenue" : "Orders"} chart, ${report.range}. Sample data.`}>
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f57c1f" stopOpacity="0.2" /><stop offset="100%" stopColor="#f57c1f" stopOpacity="0.01" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((tick) => <g key={tick}><line x1="62" x2="680" y1={220 - tick * 44.5} y2={220 - tick * 44.5} className="admin-chart__grid" /><text x="46" y={224 - tick * 44.5} textAnchor="end">{metric === "revenue" ? `$${(top * tick / 4 / 1000).toFixed(0)}k` : Math.round(top * tick / 4)}</text></g>)}
        <path d={`${line} L 680,220 L 62,220 Z`} fill={`url(#${gradientId})`} /><path d={line} fill="none" stroke="#f57c1f" strokeWidth="3" strokeLinecap="round" />
        {selected && <line x1={selected.x} x2={selected.x} y1="30" y2="220" stroke="#f57c1f" strokeOpacity="0.3" strokeDasharray="4 4" />}
        {points.map((point, index) => <g key={report.labels[index]}><circle cx={point.x} cy={point.y} r={hovered === index ? 5 : 3} className="admin-chart__dot" /><text x={point.x} y="247" textAnchor="middle">{report.labels[index]}</text><rect x={point.x - 30} y="20" width="60" height="206" fill="transparent" onMouseEnter={() => setHovered(index)}><title>{report.labels[index]}: {metric === "revenue" ? money(values[index]) : `${values[index]} orders`}</title></rect></g>)}
      </svg>
      <p className="admin-chart__caption" aria-live="polite">{hovered === null ? report.range : `${report.labels[hovered]} · ${metric === "revenue" ? money(values[hovered]) : `${values[hovered]} orders`}`}</p>
    </div>
    <details className="admin-chart__data"><summary>View chart data</summary><table><caption>{report.range}</caption><thead><tr><th>Date</th><th>{metric === "revenue" ? "Revenue" : "Orders"}</th></tr></thead><tbody>{values.map((value, index) => <tr key={report.labels[index]}><td>{report.labels[index]}</td><td>{metric === "revenue" ? money(value) : value}</td></tr>)}</tbody></table></details>
  </section>;
}
