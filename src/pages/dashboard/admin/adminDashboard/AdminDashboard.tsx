import { useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CarFront, Check, CircleDollarSign, Download, Layers3, Package, Plus, Settings2, ShoppingBag, Users } from "lucide-react";
import { AdminSelect } from "../../components/AdminControls";
import { Badge, EmptyState, LoadingState, OrderStatusBadge, PageHeading, PaymentStatusBadge } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";
import RevenueChart from "./RevenueChart";
import { useGetAdminDashboardQuery } from "../../../../redux/fetchers/admin/adminApi";
import { formatMoney, selectCurrency } from "../../../../redux/fetchers/currency/currencySlice";
import type { DashboardOverview } from "../../../../types/api";

type Period = DashboardOverview["period"];
const PERIODS: Record<Period, string> = { week: "Last 7 days", month: "Last 30 days", quarter: "Last 90 days" };
const DONUT_COLORS = ["#f57c1f", "#e8bd97", "#65554a", "#c9a27f", "#a88f7c", "#e5ded5"];
const ACTIVITY_ICONS = { order: ShoppingBag, payment: CircleDollarSign, stock: Package, customer: Users } as const;

const timeAgo = (value: string) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDate(value);
};

const AdminDashboard = () => {
  const currency = useSelector(selectCurrency);
  const [period, setPeriod] = useState<Period>("month");
  const [exported, setExported] = useState(false);
  const { data, isLoading, isError, refetch } = useGetAdminDashboardQuery(period);

  if (isLoading) return <div className="admin-workspace"><LoadingState label="Loading your store overview…" /></div>;
  if (isError || !data) {
    return (
      <div className="admin-workspace">
        <EmptyState title="We couldn't load the overview" description="Please check your connection and try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
      </div>
    );
  }

  const rangeLabel = `${formatDate(data.range.start)} – ${formatDate(data.range.end)}`;
  const revenueChange = data.revenue.change[currency];
  const metrics = [
    { label: "Total revenue", value: formatMoney(data.revenue[currency], currency), change: `${revenueChange >= 0 ? "+" : ""}${revenueChange}%`, note: "vs. previous period", Icon: CircleDollarSign, positive: revenueChange >= 0 },
    { label: "Paid orders", value: String(data.orders.count), change: `${data.orders.change >= 0 ? "+" : ""}${data.orders.change}%`, note: `${data.orders.toFulfil} to fulfil`, Icon: ShoppingBag, positive: data.orders.change >= 0 },
    { label: "Vehicles in stock", value: String(data.inventory.units), change: `${data.lowStock.length} need attention`, note: `${data.inventory.products} listings`, Icon: CarFront, positive: data.lowStock.length === 0 },
    { label: "Customers", value: String(data.customers.total), change: `+${data.customers.new} new`, note: "in this period", Icon: Users, positive: true },
  ];
  const stockUnits = data.stockByBodyType.reduce((sum, group) => sum + group.units, 0);
  const stockGroups = [...data.stockByBodyType].sort((a, b) => b.units - a.units).map((group, index) => ({ ...group, color: DONUT_COLORS[index % DONUT_COLORS.length] }));
  let accumulated = 0;
  const donut = stockGroups.map((group) => {
    const start = accumulated;
    accumulated += (group.units / Math.max(1, stockUnits)) * 100;
    return `${group.color} ${start}% ${accumulated}%`;
  }).join(", ");

  const exportReport = () => {
    const rows = [["Date", "Revenue (USD)", "Revenue (BDT)", "Paid orders"], ...data.series.map((point) => [point.date.slice(0, 10), point.USD, point.BDT, point.orders])];
    const file = new Blob([rows.map((row) => row.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `autosphere-report-${period}-${data.range.end.slice(0, 10)}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExported(true);
  };

  return (
    <div className="admin-workspace admin-overview">
      <PageHeading eyebrow="Your store at a glance" title="Let's make it a great day." description="A clear view of your sales, customers and collection.">
        <Link className="admin-button admin-button--primary" to="/admin/create-product"><Plus aria-hidden="true" />Add product</Link>
      </PageHeading>
      <div className="admin-overview__toolbar">
        <div className="admin-overview__date"><span className="admin-live-dot" />Store overview<span className="admin-overview__date-range">{rangeLabel}</span></div>
        <div className="admin-toolbar__actions">
          <label className="admin-select"><span className="sr-only">Report period</span>
            <AdminSelect value={period} onChange={(event) => { setPeriod(event.target.value as Period); setExported(false); }}>
              {Object.entries(PERIODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </AdminSelect>
          </label>
          <button type="button" className="admin-button admin-button--secondary" onClick={exportReport}>{exported ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}<span>{exported ? "Downloaded" : "Export report"}</span></button>
        </div>
      </div>

      <div className="admin-metrics">
        {metrics.map(({ label, value, change, note, Icon, positive }) => (
          <article className="admin-metric" key={label}>
            <div className="admin-metric__top"><span>{label}</span><span className="admin-metric__icon"><Icon aria-hidden="true" /></span></div>
            <div className="admin-metric__value"><strong>{value}</strong></div>
            <p className={positive ? "admin-metric__positive" : "admin-metric__neutral"}>{positive ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}{change}<span>{note}</span></p>
          </article>
        ))}
      </div>

      <div className="admin-overview__charts">
        <RevenueChart series={data.series} currency={currency} rangeLabel={rangeLabel} />
        <section className="admin-panel admin-inventory" aria-labelledby="admin-inventory-title">
          <div className="admin-panel__heading"><div><h3 id="admin-inventory-title">Your collection</h3><p>Vehicles in stock by body type.</p></div><CarFront className="admin-panel__subtle-icon" aria-hidden="true" /></div>
          <div className="admin-donut" style={{ background: stockUnits ? `conic-gradient(${donut})` : "var(--dashboard-border)" }} role="img" aria-label={stockGroups.map((group) => `${group.label}: ${group.units} vehicles`).join(", ") || "No vehicles in stock"}>
            <div><strong>{stockUnits}</strong><span>Vehicles in stock</span></div>
          </div>
          <ul className="admin-inventory__legend">
            {stockGroups.map((group) => <li key={group.label}><span style={{ background: group.color }} /><span>{group.label}</span><strong>{group.units}</strong><span>{Math.round((group.units / Math.max(1, stockUnits)) * 100)}%</span></li>)}
          </ul>
        </section>
      </div>

      <section className="admin-panel" aria-labelledby="admin-recent-orders">
        <div className="admin-panel__heading"><div><h3 id="admin-recent-orders">Recent orders</h3><p>The latest activity from your customers.</p></div><Link className="admin-text-link" to="/admin/all-orders">View all orders <ArrowRight aria-hidden="true" /></Link></div>
        {data.recentOrders.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Status</th><th className="admin-table__right">Total</th></tr></thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td><Link className="admin-order-link" to={`/admin/all-orders?search=${encodeURIComponent(order.number)}`}>#{order.number}</Link><span className="admin-cell-note">{formatDate(order.createdAt)}</span></td>
                    <td><span>{order.customer?.name ?? order.shipping.name}</span><span className="admin-cell-note">{order.customer?.email}</span></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} /></td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td className="admin-table__right admin-table__amount">{formatMoney(order.total, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No orders yet" description="New orders will appear here." />}
      </section>

      <div className="admin-overview__lower">
        <section className="admin-panel" aria-labelledby="admin-top-cars">
          <div className="admin-panel__heading"><div><h3 id="admin-top-cars">Bestsellers</h3><p>The vehicles your customers buy most.</p></div><Link className="admin-text-link" to="/admin/get-all-products">All products <ArrowRight aria-hidden="true" /></Link></div>
          <div className="admin-highlights">
            {data.bestsellers.length ? data.bestsellers.map((product) => (
              <Link to={`/admin/update-product/${product.id}`} className="admin-highlight" key={product.id}>
                {product.image && <img src={product.image} alt={product.name} />}
                <div><h4>{product.name}</h4><p>{product.brand} · {product.totalStock} in stock</p></div>
                <strong>{formatMoney(product.price[currency], currency)}</strong><ArrowUpRight aria-hidden="true" />
              </Link>
            )) : <p className="admin-form-note">Bestsellers will appear after your first sales.</p>}
          </div>
        </section>
        <section className="admin-panel" aria-labelledby="admin-activity-title">
          <div className="admin-panel__heading"><div><h3 id="admin-activity-title">Recent activity</h3><p>Updates from around your store.</p></div></div>
          {data.activities.length ? (
            <ol className="admin-activity">
              {data.activities.map((activity, index) => {
                const type = (activity.type in ACTIVITY_ICONS ? activity.type : "order") as keyof typeof ACTIVITY_ICONS;
                const Icon = ACTIVITY_ICONS[type];
                return (
                  <li key={`${activity.type}-${activity.at}-${index}`}>
                    <span className={`admin-activity__icon admin-activity__icon--${type}`}><Icon aria-hidden="true" /></span>
                    <div><h4>{activity.title}</h4><p>{activity.description}</p><time dateTime={activity.at}>{timeAgo(activity.at)}</time></div>
                  </li>
                );
              })}
            </ol>
          ) : <p className="admin-form-note">Nothing new yet.</p>}
        </section>
      </div>

      <div className="admin-overview__bottom">
        <section className="admin-panel admin-stock" aria-labelledby="admin-stock-title">
          <div className="admin-panel__heading"><div><h3 id="admin-stock-title">Inventory watch</h3><p>Colours that are running low.</p></div><span className="admin-count">{data.lowStock.length}</span></div>
          {data.lowStock.length ? data.lowStock.map((item) => (
            <div className="admin-stock__item" key={item.variantId}>
              {item.image ? <img src={item.image} alt="" /> : <span />}
              <div><h4>{item.name} · {item.variantName}</h4><Badge tone={item.stock === 0 ? "sold" : "pending"}>{item.stock === 0 ? "Out of stock" : `${item.stock} remaining`}</Badge></div>
              <Link className="admin-icon-button" aria-label={`Edit ${item.name}`} to={`/admin/update-product/${item.productId}`}><ArrowUpRight aria-hidden="true" /></Link>
            </div>
          )) : <p className="admin-form-note">Your inventory is looking healthy.</p>}
        </section>
        <section className="admin-panel admin-catalog-setup" aria-labelledby="admin-catalog-title">
          <div className="admin-panel__heading"><div><h3 id="admin-catalog-title">Make the catalog your own.</h3><p>Organize the options you use when adding a car.</p></div><Settings2 className="admin-panel__subtle-icon" aria-hidden="true" /></div>
          <div className="admin-catalog-shortcuts">
            {[{ id: "brands", name: "Brands", Icon: CarFront }, { id: "bodyTypes", name: "Body types", Icon: Layers3 }, { id: "colors", name: "Colors", Icon: Package }].map(({ id, name, Icon }) => (
              <Link to={`/admin/product-settings?group=${id}`} key={id}><Icon aria-hidden="true" /><span>{name}</span></Link>
            ))}
          </div>
          <Link className="admin-text-link" to="/admin/product-settings">Manage product settings <ArrowRight aria-hidden="true" /></Link>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
