import { useState } from "react";
import { SummaryNoteSkeleton, SummaryValueSkeleton, TableSkeleton } from "../../components/DashboardSkeletons";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, ArrowUpRight, FileDown, PackageCheck, Truck, Undo2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminSelect } from "../../components/AdminControls";
import { EmptyState, Modal, OrderStatusBadge, PageHeading, PaymentStatusBadge, SearchField } from "../../components/DashboardUi";
import DashboardPagination from "../../components/DashboardPagination";
import { OrderDetails, OrderItemsCell } from "../../components/OrderParts";
import { formatDate, orderStatusLabel, paymentStatusLabel } from "../../components/dashboardFormat";
import { useDebouncedValue } from "../../components/useDebouncedValue";
import { useAdminCancelOrderMutation, useGetAdminOrderSummaryQuery, useGetAdminOrdersQuery, useUpdateAdminOrderStatusMutation } from "../../../../redux/fetchers/admin/adminApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { useGetCountriesQuery, useGetRegionsQuery } from "../../../../redux/fetchers/account/locationApi";
import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";
import type { Order, OrderStatus, PaymentMethod, PaymentStatus } from "../../../../types/api";
import { PAYMENT_METHOD_LABEL } from "../../../../utils/orderCharges";
import { useInvoiceDownload } from "../../../../utils/useInvoiceDownload";

const PAGE_SIZE = 10;
const STATUSES: (OrderStatus | "")[] = ["", "PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const PAYMENTS: PaymentStatus[] = ["PAID", "UNPAID", "FAILED", "EXPIRED", "REFUNDED", "PARTIALLY_REFUNDED"];
/** Matches the API: paid orders, and cash orders (paid on delivery), move through fulfilment. */
const NEXT_STATUS: Partial<Record<OrderStatus, ("SHIPPED" | "DELIVERED")[]>> = { PROCESSING: ["SHIPPED", "DELIVERED"], SHIPPED: ["DELIVERED"] };

const cashDue = (order: Order) => order.paymentMethod === "COD" && order.paymentStatus === "UNPAID";
const canFulfil = (order: Order) => order.paymentStatus === "PAID" || cashDue(order);
/** Online: unpaid pending orders, or paid ones (refunded). Cash: until it is delivered. */
const canCancel = (order: Order) => order.status !== "CANCELLED" && (cashDue(order)
  ? order.status !== "DELIVERED"
  : order.paymentMethod === "STRIPE" && (order.paymentStatus === "PAID" || order.status === "PENDING"));
const refunds = (order: Order | null) => !!order && order.paymentMethod === "STRIPE" && order.paymentStatus === "PAID";

export default function AdminOrders() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [payment, setPayment] = useState<PaymentStatus | "">("");
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<Order | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const { data: summary, isError: summaryFailed } = useGetAdminOrderSummaryQuery();
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminOrdersQuery({
    page, limit: PAGE_SIZE, search: debouncedSearch || undefined, status: status || undefined, paymentStatus: payment || undefined, paymentMethod: method || undefined,
    country: country || undefined, region: region || undefined,
  });
  const { data: countries = [] } = useGetCountriesQuery();
  const { data: regions = [] } = useGetRegionsQuery(country, { skip: !country });
  const [updateStatus, { isLoading: updating }] = useUpdateAdminOrderStatusMutation();
  const [cancelOrder, { isLoading: cancelling }] = useAdminCancelOrderMutation();
  const orders = data?.items ?? [];
  // Read the open order from the list so it refreshes after a status change.
  const selected = orders.find((order) => order.id === selectedId) ?? null;

  const moveTo = async (order: Order, next: "SHIPPED" | "DELIVERED") => {
    try {
      await updateStatus({ id: order.id, status: next }).unwrap();
      toast.success(`Order #${order.number} is now ${orderStatusLabel(next).toLowerCase()}.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't update this order."));
    }
  };

  const { download, downloadingId } = useInvoiceDownload({ admin: true });

  const cancel = async () => {
    if (!confirmCancel) return;
    try {
      const result = await cancelOrder(confirmCancel.id).unwrap();
      toast.success(result.paymentStatus === "REFUNDED" || result.paymentStatus === "PARTIALLY_REFUNDED"
        ? `Order #${result.number} was refunded and cancelled.`
        : `Order #${result.number} was cancelled.`);
      setConfirmCancel(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't cancel this order."));
    }
  };

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setPage(1); };
  const cards = [
    { title: "Total orders", count: summary?.total, note: `${summary?.payment.PAID ?? 0} paid` },
    { title: "To fulfil", count: summary?.status.PROCESSING, note: "Paid or cash on delivery, ready to ship" },
    { title: "On the way", count: summary?.status.SHIPPED, note: "Shipped to the customer" },
    { title: "Delivered", count: summary?.status.DELIVERED, note: "A new journey started" },
  ];

  const actionsFor = (order: Order) => (
    <>
      {order.hasInvoice && (
        <button type="button" className="admin-icon-button" onClick={() => download(order)} disabled={downloadingId === order.id} aria-label={`Download the invoice for order ${order.number}`} title="Download invoice">
          <FileDown aria-hidden="true" />
        </button>
      )}
      {canFulfil(order) && NEXT_STATUS[order.status]?.map((next) => (
        <button key={next} type="button" className="admin-button admin-button--primary" disabled={updating} onClick={() => moveTo(order, next)}>
          {next === "SHIPPED" ? <Truck aria-hidden="true" /> : <PackageCheck aria-hidden="true" />}
          {next === "DELIVERED" && cashDue(order) ? "Delivered & cash collected" : `Mark as ${orderStatusLabel(next).toLowerCase()}`}
        </button>
      ))}
      {canCancel(order) && (
        <button type="button" className="admin-button admin-button--secondary" onClick={() => setConfirmCancel(order)}>
          {refunds(order) ? <Undo2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}{refunds(order) ? "Refund & cancel" : "Cancel order"}
        </button>
      )}
    </>
  );

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="From checkout to handover" title="Orders" description="Track every order from payment to delivery.">
        <Link className="admin-button admin-button--secondary" to="/admin/get-all-products">Browse inventory <ArrowRight aria-hidden="true" /></Link>
      </PageHeading>
      <div className="admin-summary-cards">
        {cards.map((item) => <article key={item.title}><p>{item.title}</p><strong>{summary || summaryFailed ? item.count ?? "—" : <SummaryValueSkeleton />}</strong><span>{summary || summaryFailed ? item.note : <SummaryNoteSkeleton />}</span></article>)}
      </div>
      <section className="admin-panel" aria-label="Orders list" aria-busy={isFetching}>
        <div className="admin-tabs" aria-label="Filter order status">
          {STATUSES.map((value) => (
            <button key={value || "all"} type="button" aria-pressed={status === value} onClick={() => resetPage(setStatus)(value)}>
              {value ? orderStatusLabel(value) : "All orders"}<span>{value ? summary?.status[value] ?? 0 : summary?.total ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="admin-table-toolbar">
          <SearchField value={search} onChange={resetPage(setSearch)} placeholder="Search order number, customer or email…" />
          <label className="admin-select"><span className="sr-only">Delivery country</span>
            <AdminSelect value={country} onChange={(event) => { setCountry(event.target.value); setRegion(""); setPage(1); }}>
              <option value="">All countries</option>
              {countries.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </AdminSelect>
          </label>
          {country && (
            <label className="admin-select"><span className="sr-only">Delivery region</span>
              <AdminSelect value={region} onChange={(event) => resetPage(setRegion)(event.target.value)}>
                <option value="">{country === "BD" ? "All divisions" : "All regions"}</option>
                {regions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </AdminSelect>
            </label>
          )}
          <label className="admin-select"><span className="sr-only">Payment method</span>
            <AdminSelect value={method} onChange={(event) => resetPage(setMethod)(event.target.value as PaymentMethod | "")}>
              <option value="">All methods</option>
              <option value="STRIPE">{PAYMENT_METHOD_LABEL.STRIPE}</option>
              <option value="COD">{PAYMENT_METHOD_LABEL.COD}</option>
            </AdminSelect>
          </label>
          <label className="admin-select"><span className="sr-only">Payment status</span>
            <AdminSelect value={payment} onChange={(event) => resetPage(setPayment)(event.target.value as PaymentStatus | "")}>
              <option value="">All payments</option>
              {PAYMENTS.map((value) => <option key={value} value={value}>{paymentStatusLabel(value)}</option>)}
            </AdminSelect>
          </label>
        </div>
        {isLoading ? <TableSkeleton label="Loading orders…" columns={["Order", "Customer", "Vehicle", "Payment", "Status", { label: "Total", right: true }, { label: "Details", srOnly: true }]} /> : isError ? (
          <EmptyState title="We couldn't load orders" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : orders.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Vehicle</th><th>Payment</th><th>Status</th><th className="admin-table__right">Total</th><th><span className="sr-only">Details</span></th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><button type="button" className="admin-order-link" onClick={() => setSelectedId(order.id)}>#{order.number}</button><span className="admin-cell-note">{formatDate(order.createdAt)}</span></td>
                    <td><span>{order.customer?.name ?? order.shipping.name}</span><span className="admin-cell-note">{order.customer?.email}</span></td>
                    <td><OrderItemsCell order={order} /></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} />{order.paymentMethod === "COD" && <span className="admin-cell-note">Cash on delivery</span>}</td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td className="admin-table__right admin-table__amount">{formatMoney(order.total, order.currency)}</td>
                    <td><button type="button" className="admin-icon-button" aria-label={`View order ${order.number}`} onClick={() => setSelectedId(order.id)}><ArrowUpRight aria-hidden="true" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState />}
        <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data?.meta.total ?? 0} onChange={setPage} /></div>
      </section>

      <Modal open={selected !== null} onOpenChange={(open) => { if (!open) setSelectedId(null); }} title={`Order #${selected?.number ?? ""}`} description={selected?.customer ? `${selected.customer.name} · ${selected.customer.email}${selected.customer.phone ? ` · ${selected.customer.phone}` : ""}` : "Order details"}>
        {selected && <OrderDetails order={selected} actions={actionsFor(selected)} />}
      </Modal>

      <Modal open={confirmCancel !== null} onOpenChange={(open) => { if (!open) setConfirmCancel(null); }}
        title={refunds(confirmCancel) ? `Refund order #${confirmCancel?.number ?? ""}?` : `Cancel order #${confirmCancel?.number ?? ""}?`}
        description={refunds(confirmCancel)
          ? `The customer gets ${formatMoney((confirmCancel?.total ?? 0) - (confirmCancel?.amountRefunded ?? 0), confirmCancel?.currency ?? "USD")} back through Stripe and the vehicles return to stock. This can't be undone.`
          : confirmCancel && cashDue(confirmCancel)
            ? "This is a cash-on-delivery order, so nothing was paid. The reserved vehicles return to stock and the customer is emailed."
            : "The payment link stops working and the reserved vehicles return to stock."}>
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setConfirmCancel(null)}>Keep order</button>
          <button type="button" className="admin-button admin-button--primary" onClick={cancel} disabled={cancelling}>{cancelling ? "Working…" : refunds(confirmCancel) ? "Refund & cancel" : "Cancel order"}</button>
        </div></div>
      </Modal>
    </div>
  );
}
