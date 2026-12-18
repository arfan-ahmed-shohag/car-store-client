import { AdminSelect } from "../../components/AdminControls";
import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { AdminEmpty, AdminOrdersTable, AdminPageHeading, AdminSearch } from "./AdminUi";
import { useAdminDemo } from "./adminDemoContext";
import DashboardPagination from "../../components/DashboardPagination";

export default function AdminOrders() {
  const { orders, customers, products } = useAdminDemo();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All orders");
  const [payment, setPayment] = useState("");
  const [page, setPage] = useState(1);
  const statuses = ["All orders", "Pending", "Processing", "Delivered", "Cancelled"];
  const filtered = orders.filter((order) => {
    const customer = customers.find((item) => item.id === order.customerId);
    const product = products.find((item) => item.id === order.productId);
    return `${order.id} ${customer?.name} ${customer?.email} ${product?.name}`.toLowerCase().includes(search.toLowerCase()) && (status === "All orders" || order.status === status) && (!payment || order.payment === payment);
  });
  const pageSize = 6;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  return <div className="admin-workspace"><AdminPageHeading eyebrow="From checkout to handover" title="Orders" description="A place to keep track of every customer's next drive."><Link className="admin-button admin-button--secondary" to="/admin/get-all-products">Browse inventory <ArrowRight aria-hidden="true" /></Link></AdminPageHeading>
    <div className="admin-summary-cards">{[{ title: "Total orders", count: orders.length, note: "In this preview" }, { title: "To process", count: orders.filter((item) => item.status === "Pending").length, note: "Ready for a closer look" }, { title: "In progress", count: orders.filter((item) => item.status === "Processing").length, note: "On the way to handover" }, { title: "Delivered", count: orders.filter((item) => item.status === "Delivered").length, note: "A new journey started" }].map((item) => <article key={item.title}><p>{item.title}</p><strong>{item.count}</strong><span>{item.note}</span></article>)}</div>
    <section className="admin-panel" aria-label="Orders list"><div className="admin-tabs" aria-label="Filter order status">{statuses.map((value) => <button key={value} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{value}<span>{value === "All orders" ? orders.length : orders.filter((item) => item.status === value).length}</span></button>)}</div><div className="admin-table-toolbar"><AdminSearch value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search order, customer or vehicle…" /><label className="admin-select"><span className="sr-only">Payment status</span><AdminSelect value={payment} onChange={(event) => { setPayment(event.target.value); setPage(1); }}><option value="">All payments</option><option>Paid</option><option>Pending</option><option>Refunded</option></AdminSelect></label></div>{filtered.length ? <AdminOrdersTable orders={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)} /> : <AdminEmpty />}<div className="admin-table-pagination"><DashboardPagination current={currentPage} pageSize={pageSize} total={filtered.length} onChange={setPage} /></div></section>
  </div>;
}
