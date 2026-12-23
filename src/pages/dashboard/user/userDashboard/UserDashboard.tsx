import { Link } from "react-router";
import { Sk } from "../../../../components/skeleton/Sk";
import { SummaryCardsSkeleton, TableSkeleton } from "../../components/DashboardSkeletons";
import { ArrowRight, CreditCard } from "lucide-react";
import { useAppSelector } from "../../../../redux/hooks";
import { user as selectUser } from "../../../../redux/fetchers/auth/authSlice";
import { formatMoney, selectCurrency } from "../../../../redux/fetchers/currency/currencySlice";
import { useGetMyDashboardQuery } from "../../../../redux/fetchers/account/accountApi";
import { useGetMyOrdersQuery } from "../../../../redux/fetchers/orders/orderApi";
import { Avatar, EmptyState, OrderStatusBadge, PageHeading, PaymentStatusBadge } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";
import { OrderItemsCell } from "../../components/OrderParts";
import { usePayForOrder } from "../../components/usePayForOrder";
import PendingReviews from "../showReview/PendingReviews";

const UserDashboard = () => {
  const currentUser = useAppSelector(selectUser);
  const currency = useAppSelector(selectCurrency);
  const { data: summary, isLoading } = useGetMyDashboardQuery();
  const { data: recent, isLoading: ordersLoading } = useGetMyOrdersQuery({ page: 1, limit: 5 });
  const { pay, payingId } = usePayForOrder();
  const status = summary?.status ?? {};
  const inProgress = (status.PENDING ?? 0) + (status.PROCESSING ?? 0) + (status.SHIPPED ?? 0);
  const awaitingPayment = (recent?.items ?? []).filter((order) => order.canPay);
  const otherCurrency = currency === "USD" ? "BDT" : "USD";

  const cards = [
    { title: "Orders", count: summary?.orders ?? 0, note: "Placed with AutoSphere" },
    { title: "In progress", count: inProgress, note: "Awaiting payment or delivery" },
    { title: "Delivered", count: status.DELIVERED ?? 0, note: "Cars already on the road" },
    { title: "Reviews", count: summary?.reviews ?? 0, note: "Thanks for sharing" },
  ];

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Your workspace" title={`Welcome back${currentUser ? `, ${currentUser.firstName}` : ""}!`} description="Your orders, payments and reviews in one place.">
        <Link className="admin-button admin-button--primary" to="/products">Find your next car <ArrowRight aria-hidden="true" /></Link>
      </PageHeading>

      {isLoading ? (
        <>
          <SummaryCardsSkeleton count={cards.length} />
          <section className="admin-panel" aria-hidden="true">
            <div className="admin-panel__heading">
              <div className="admin-person"><Sk w={40} h={40} className="sk-circle" /><div style={{ display: "grid", gap: 8 }}><Sk w={160} h={16} /><Sk w={200} h={12} /></div></div>
              <div style={{ display: "grid", gap: 8, justifyItems: "end" }}><Sk w={70} h={12} /><Sk w={120} h={20} /></div>
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="admin-summary-cards">
            {cards.map((item) => <article key={item.title}><p>{item.title}</p><strong>{item.count}</strong><span>{item.note}</span></article>)}
          </div>

          <section className="admin-panel">
            <div className="admin-panel__heading">
              <div className="admin-person">
                <Avatar name={currentUser?.fullName ?? "Customer"} imageUrl={currentUser?.avatarUrl} seed={currentUser?.id} />
                <div><h3>{currentUser?.fullName}</h3><p>{currentUser?.email}</p></div>
              </div>
              <div style={{ textAlign: "right" }}>
                <p>Total spent</p>
                <h3>{formatMoney(summary?.spent[currency] ?? 0, currency)}</h3>
                {(summary?.spent[otherCurrency] ?? 0) > 0 && <p>+ {formatMoney(summary!.spent[otherCurrency], otherCurrency)}</p>}
              </div>
            </div>
          </section>
        </>
      )}

      {awaitingPayment.length > 0 && (
        <section className="admin-panel" aria-labelledby="awaiting-payment-title">
          <div className="admin-panel__heading"><div><h3 id="awaiting-payment-title">Waiting for your payment</h3><p>Your cars are reserved until the time shown. Pay to confirm them.</p></div></div>
          <div className="admin-table-scroll">
            <table className="admin-table">
              <tbody>
                {awaitingPayment.map((order) => (
                  <tr key={order.id}>
                    <td>{order.number}<span className="admin-cell-note">{order.status === "CANCELLED" ? "Time ran out. You can still pay" : `Pay before ${order.expiresAt ? new Date(order.expiresAt).toLocaleString() : "—"}`}</span></td>
                    <td><OrderItemsCell order={order} /></td>
                    <td className="admin-table__right admin-table__amount">{formatMoney(order.total, order.currency)}</td>
                    <td><div className="admin-table__actions"><button type="button" className="admin-button admin-button--primary" onClick={() => pay(order)} disabled={payingId === order.id}><CreditCard aria-hidden="true" />Pay now</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <PendingReviews limit={3} />

      <section className="admin-panel" aria-labelledby="recent-orders-title">
        <div className="admin-panel__heading">
          <div><h3 id="recent-orders-title">Recent orders</h3><p>Your latest purchases.</p></div>
          <Link className="admin-text-link" to="/user/order">View all <ArrowRight aria-hidden="true" /></Link>
        </div>
        {ordersLoading ? <TableSkeleton rows={4} label="Loading your orders…" columns={["Order", "Cars", "Payment", "Status", { label: "Total", right: true }]} /> : !recent?.items.length ? (
          <EmptyState title="No orders yet" description="When you buy a car, you can follow it here." />
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Cars</th><th>Payment</th><th>Status</th><th className="admin-table__right">Total</th></tr></thead>
              <tbody>
                {recent.items.map((order) => (
                  <tr key={order.id}>
                    <td>{order.number}<span className="admin-cell-note">{formatDate(order.createdAt)}</span></td>
                    <td><OrderItemsCell order={order} /></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} />{order.paymentMethod === "COD" && <span className="admin-cell-note">Cash on delivery</span>}</td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td className="admin-table__right admin-table__amount">{formatMoney(order.total, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default UserDashboard;
