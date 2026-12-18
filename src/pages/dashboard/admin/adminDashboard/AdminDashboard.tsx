import { AdminSelect } from "../demo/AdminControls";
import { useState } from "react";
import { Link } from "react-router";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CarFront, Check, CircleDollarSign, Download, Layers3, Package, Plus, Settings2, ShoppingBag, Users } from "lucide-react";
import { AdminBadge, AdminOrdersTable, AdminPageHeading } from "../demo/AdminUi";
import { useAdminDemo } from "../demo/adminDemoContext";
import { demoActivities, money, revenuePeriods, type RevenuePeriod } from "../demo/adminDemoData";
import RevenueChart from "../demo/RevenueChart";

const AdminDashboard = () => {
  const { products, orders, customers, options } = useAdminDemo();
  const [period, setPeriod] = useState<RevenuePeriod>("month");
  const [exported, setExported] = useState(false);
  const report = revenuePeriods[period];
  const lowStock = products.filter((product) => product.stock <= 3);
  const units = products.reduce((sum, product) => sum + product.stock, 0);
  const metrics = [
    { label: "Total revenue", value: money(report.revenue.reduce((sum, value) => sum + value, 0)), change: "+12.8%", note: "vs. previous period", Icon: CircleDollarSign, trend: [10, 18, 12, 23, 19, 27, 35], positive: true },
    { label: "Total orders", value: report.orders.reduce((sum, value) => sum + value, 0).toString(), change: "+8.2%", note: "vs. previous period", Icon: ShoppingBag, trend: [12, 18, 16, 25, 22, 29, 34], positive: true },
    { label: "Vehicles in stock", value: String(units), change: `${lowStock.length} need attention`, note: `${products.length} product listings`, Icon: CarFront, trend: [30, 25, 28, 20, 24, 16, 18], positive: false },
    { label: "Customers", value: String(customers.length), change: "+2 this month", note: "Building your community", Icon: Users, trend: [8, 10, 16, 14, 21, 28, 34], positive: true },
  ];
  const bestsellers = [products[0], products[3], products[2], products[1]].filter(Boolean);
  const stockGroups = [
    { label: "Sedan", value: products.filter((product) => product.bodyTypeId === "body-1").reduce((sum, product) => sum + product.stock, 0), color: "#f57c1f" },
    { label: "Hatchback", value: products.filter((product) => product.bodyTypeId === "body-3").reduce((sum, product) => sum + product.stock, 0), color: "#e8bd97" },
    { label: "SUV", value: products.filter((product) => product.bodyTypeId === "body-2").reduce((sum, product) => sum + product.stock, 0), color: "#65554a" },
    { label: "Coupe & other", value: products.filter((product) => !["body-1", "body-2", "body-3"].includes(product.bodyTypeId)).reduce((sum, product) => sum + product.stock, 0), color: "#e5ded5" },
  ];
  let accumulated = 0;
  const donut = stockGroups.map((group) => { const start = accumulated; accumulated += group.value / Math.max(1, units) * 100; return `${group.color} ${start}% ${accumulated}%`; }).join(", ");

  const exportReport = () => {
    const rows = [["Period", "Date", "Revenue (USD)", "Orders"], ...report.labels.map((label, index) => [report.label, label, report.revenue[index], report.orders[index]])];
    const file = new Blob([rows.map((row) => row.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `autosphere-demo-report-${period}.csv`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExported(true);
  };

  return (
    <div className="admin-workspace admin-overview">
      <AdminPageHeading eyebrow="Your store at a glance" title="Let's make it a great day." description="A clear view of your sales, customers and collection."><Link className="admin-button admin-button--primary" to="/admin/create-product"><Plus aria-hidden="true" />Add product</Link></AdminPageHeading>
      <div className="admin-overview__toolbar"><div className="admin-overview__date"><span className="admin-live-dot" />Store overview<span className="admin-overview__date-range">{report.range}</span></div><div className="admin-toolbar__actions"><label className="admin-select"><span className="sr-only">Report period</span><AdminSelect value={period} onChange={(event) => { setPeriod(event.target.value as RevenuePeriod); setExported(false); }}>{Object.entries(revenuePeriods).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</AdminSelect></label><button type="button" className="admin-button admin-button--secondary" onClick={exportReport}>{exported ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}<span>{exported ? "Downloaded" : "Export report"}</span></button></div></div>

      <div className="admin-metrics">{metrics.map(({ label, value, change, note, Icon, trend, positive }) => <article className="admin-metric" key={label}><div className="admin-metric__top"><span>{label}</span><span className="admin-metric__icon"><Icon aria-hidden="true" /></span></div><div className="admin-metric__value"><strong>{value}</strong><svg viewBox="0 0 84 40" aria-hidden="true"><polyline points={trend.map((point, index) => `${index * 13 + 2},${40 - point}`).join(" ")} fill="none" stroke={positive ? "#749583" : "#d4a575"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></div><p className={positive ? "admin-metric__positive" : "admin-metric__neutral"}>{positive ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}{change}<span>{note}</span></p></article>)}</div>

      <div className="admin-overview__charts"><RevenueChart period={period} /><section className="admin-panel admin-inventory" aria-labelledby="admin-inventory-title"><div className="admin-panel__heading"><div><h3 id="admin-inventory-title">Your collection</h3><p>Available vehicles by body type.</p></div><CarFront className="admin-panel__subtle-icon" aria-hidden="true" /></div><div className="admin-donut" style={{ background: units ? `conic-gradient(${donut})` : "var(--dashboard-border)" }} role="img" aria-label={stockGroups.map((group) => `${group.label}: ${group.value} vehicles`).join(", ")}><div><strong>{units}</strong><span>Vehicles in stock</span></div></div><ul className="admin-inventory__legend">{stockGroups.map((group) => <li key={group.label}><span style={{ background: group.color }} /><span>{group.label}</span><strong>{group.value}</strong><span>{Math.round(group.value / Math.max(1, units) * 100)}%</span></li>)}</ul></section></div>

      <section className="admin-panel" aria-labelledby="admin-recent-orders"><div className="admin-panel__heading"><div><h3 id="admin-recent-orders">Recent orders</h3><p>The latest activity from your customers.</p></div><Link className="admin-text-link" to="/admin/all-orders">View all orders <ArrowRight aria-hidden="true" /></Link></div><AdminOrdersTable orders={orders.slice(0, 5)} compact /></section>

      <div className="admin-overview__lower"><section className="admin-panel" aria-labelledby="admin-top-cars"><div className="admin-panel__heading"><div><h3 id="admin-top-cars">Collection highlights</h3><p>Featured vehicles from your inventory.</p></div><Link className="admin-text-link" to="/admin/get-all-products">All products <ArrowRight aria-hidden="true" /></Link></div><div className="admin-highlights">{bestsellers.map((product) => <Link to={`/admin/update-product/${product.id}`} className="admin-highlight" key={product.id}><img src={product.images[0]} alt={product.name} /><div><h4>{product.name}</h4><p>{options.brands.find((brand) => brand.id === product.brandId)?.name} · {product.stock} in stock</p></div><strong>{money(product.price)}</strong><ArrowUpRight aria-hidden="true" /></Link>)}</div></section><section className="admin-panel" aria-labelledby="admin-activity-title"><div className="admin-panel__heading"><div><h3 id="admin-activity-title">Recent activity</h3><p>A few updates around your store.</p></div></div><ol className="admin-activity">{demoActivities.map((activity) => <li key={activity.id}><span className={`admin-activity__icon admin-activity__icon--${activity.type}`}>{activity.type === "order" ? <ShoppingBag aria-hidden="true" /> : activity.type === "payment" ? <CircleDollarSign aria-hidden="true" /> : activity.type === "stock" ? <Package aria-hidden="true" /> : <Users aria-hidden="true" />}</span><div><h4>{activity.title}</h4><p>{activity.description}</p><time>{activity.time}</time></div></li>)}</ol></section></div>

      <div className="admin-overview__bottom"><section className="admin-panel admin-stock" aria-labelledby="admin-stock-title"><div className="admin-panel__heading"><div><h3 id="admin-stock-title">Inventory watch</h3><p>A little attention goes a long way.</p></div><span className="admin-count">{lowStock.length}</span></div>{lowStock.length ? lowStock.map((product) => <div className="admin-stock__item" key={product.id}><img src={product.images[0]} alt="" /><div><h4>{product.name}</h4><AdminBadge tone={product.stock === 0 ? "sold" : "pending"}>{product.stock === 0 ? "Out of stock" : `${product.stock} remaining`}</AdminBadge></div><Link className="admin-icon-button" aria-label={`Edit ${product.name}`} to={`/admin/update-product/${product.id}`}><ArrowUpRight aria-hidden="true" /></Link></div>) : <p className="admin-form-note">Your inventory is looking healthy.</p>}</section><section className="admin-panel admin-catalog-setup" aria-labelledby="admin-catalog-title"><div className="admin-panel__heading"><div><h3 id="admin-catalog-title">Make the catalog your own.</h3><p>Organize the options you use when adding a car.</p></div><Settings2 className="admin-panel__subtle-icon" aria-hidden="true" /></div><div className="admin-catalog-shortcuts">{[{ id: "brands", name: "Brands", Icon: CarFront }, { id: "bodyTypes", name: "Body types", Icon: Layers3 }, { id: "categories", name: "Categories", Icon: Package }].map(({ id, name, Icon }) => <Link to={`/admin/product-settings?group=${id}`} key={id}><Icon aria-hidden="true" /><strong>{options[id as "brands" | "bodyTypes" | "categories"].length}</strong><span>{name}</span></Link>)}</div><Link className="admin-text-link" to="/admin/product-settings">Manage product settings <ArrowRight aria-hidden="true" /></Link></section></div>
      <p className="admin-preview-note">Preview workspace · Figures and records shown here are sample data.</p>
    </div>
  );
};

export default AdminDashboard;
