import { useState } from "react";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, CreditCard, FileDown, MapPin, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useCancelMyOrderMutation, useGetMyOrdersQuery } from "../../../../redux/fetchers/orders/orderApi";
import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import type { Order, OrderStatus } from "../../../../types/api";
import DashboardPagination from "../../components/DashboardPagination";
import { EmptyState, Modal, OrderStatusBadge, PageHeading, PaymentStatusBadge } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";
import { useInvoiceDownload } from "../../../../utils/useInvoiceDownload";
import { OrderDetails, OrderItemsCell } from "../../components/OrderParts";
import { usePayForOrder } from "../../components/usePayForOrder";

const PAGE_SIZE = 8;
const TABS: { label: string; status?: OrderStatus }[] = [
  { label: "All orders" }, { label: "Pending", status: "PENDING" }, { label: "Processing", status: "PROCESSING" },
  { label: "Shipped", status: "SHIPPED" }, { label: "Delivered", status: "DELIVERED" }, { label: "Cancelled", status: "CANCELLED" },
];

const GetMyOrder = () => {
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Order | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<Order | null>(null);
  const { data, isLoading, isFetching, isError, refetch } = useGetMyOrdersQuery({ page, limit: PAGE_SIZE, status: TABS[tab].status });
  const [cancelOrder, { isLoading: cancelling }] = useCancelMyOrderMutation();
  const { pay, payingId } = usePayForOrder();
  const { download, downloadingId } = useInvoiceDownload();
  const orders = data?.items ?? [];

  const cancel = async () => {
    if (!confirmCancel) return;
    try {
      await cancelOrder(confirmCancel.id).unwrap();
      toast.success(`Order ${confirmCancel.number} was cancelled and the cars were released.`);
      setConfirmCancel(null);
      setSelected(null);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't cancel this order. Please try again."));
    }
  };

  const actionsFor = (order: Order) => (
    <>
      {order.canPay && <button type="button" className="admin-button admin-button--primary" onClick={() => pay(order)} disabled={payingId === order.id}><CreditCard aria-hidden="true" />Pay now</button>}
      {(order.status === "PROCESSING" || order.status === "SHIPPED") && <Link className="admin-button admin-button--secondary" to={`/track-order?order=${encodeURIComponent(order.number)}`}><MapPin aria-hidden="true" />Track</Link>}
      {order.hasInvoice && <button type="button" className="admin-button admin-button--secondary" onClick={() => download(order)} disabled={downloadingId === order.id} aria-label={`Download the invoice for order ${order.number}`}><FileDown aria-hidden="true" />Invoice</button>}
      {order.canCancel && <button type="button" className="admin-button admin-button--secondary" onClick={() => setConfirmCancel(order)}><XCircle aria-hidden="true" />Cancel</button>}
    </>
  );

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Your purchases" title="My orders" description="Follow each order from payment to handover.">
        <Link className="admin-button admin-button--secondary" to="/products">Browse cars <ArrowRight aria-hidden="true" /></Link>
      </PageHeading>

      <section className="admin-panel" aria-label="Orders list">
        <div className="admin-tabs" aria-label="Filter by order status">
          {TABS.map((item, index) => <button key={item.label} type="button" aria-pressed={tab === index} onClick={() => { setTab(index); setPage(1); }}>{item.label}</button>)}
        </div>
        {isLoading ? <TableSkeleton label="Loading your orders…" columns={["Order", "Cars", "Payment", "Status", { label: "Total", right: true }, { label: "Actions", right: true }]} /> : isError ? (
          <EmptyState title="We couldn't load your orders" description="Please check your connection and try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : orders.length === 0 ? (
          <EmptyState title="No orders here yet" description="When you buy a car, you can follow it here."><Link className="admin-button admin-button--primary" to="/products">Find a car</Link></EmptyState>
        ) : (
          <div className="admin-table-scroll" aria-busy={isFetching}>
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Cars</th><th>Payment</th><th>Status</th><th className="admin-table__right">Total</th><th className="admin-table__right">Actions</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><button type="button" className="admin-order-link" onClick={() => setSelected(order)}>{order.number}</button><span className="admin-cell-note">{formatDate(order.createdAt)}</span></td>
                    <td><OrderItemsCell order={order} /></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} />{order.paymentMethod === "COD" && <span className="admin-cell-note">Cash on delivery</span>}</td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td className="admin-table__right admin-table__amount">{formatMoney(order.total, order.currency)}</td>
                    <td><div className="admin-table__actions">{actionsFor(order)}<button type="button" className="admin-icon-button" aria-label={`View order ${order.number}`} onClick={() => setSelected(order)}><ArrowUpRight aria-hidden="true" /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.meta.total > 0 && <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data.meta.total} onChange={setPage} /></div>}
      </section>

      <Modal open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }} title={`Order ${selected?.number ?? ""}`} description="Cars, payment and delivery details.">
        {selected && <OrderDetails order={selected} actions={actionsFor(selected)} />}
      </Modal>

      <Modal open={confirmCancel !== null} onOpenChange={(open) => { if (!open) setConfirmCancel(null); }} title={`Cancel order ${confirmCancel?.number ?? ""}?`} description="The reserved cars will be released and the payment link will stop working.">
        <div className="admin-modal__body">
          <div className="admin-modal__actions">
            <button type="button" className="admin-button admin-button--secondary" onClick={() => setConfirmCancel(null)}>Keep order</button>
            <button type="button" className="admin-button admin-button--primary" onClick={cancel} disabled={cancelling}>{cancelling ? "Cancelling…" : "Yes, cancel order"}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default GetMyOrder;
