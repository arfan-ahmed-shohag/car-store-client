import type { ReactNode } from "react";
import { Link } from "react-router";
import { formatMoney } from "../../../redux/fetchers/currency/currencySlice";
import { formatAddress } from "../../../components/address/addressFormat";
import type { Order } from "../../../types/api";
import { chargeRows, PAYMENT_METHOD_LABEL } from "../../../utils/orderCharges";
import { OrderStatusBadge, PaymentStatusBadge } from "./DashboardUi";
import { formatDate } from "./dashboardFormat";

export function OrderItemsCell({ order }: { order: Order }) {
  const first = order.items[0];
  return (
    <div className="admin-person">
      {first?.image ? <img src={first.image} alt="" style={{ width: 48, height: 36, borderRadius: 4, objectFit: "cover" }} /> : null}
      <div>
        <span>{first ? first.name : "Order"}</span>
        <span className="admin-cell-note">{first?.variantName}{order.items.length > 1 ? ` · +${order.items.length - 1} more` : ""}</span>
      </div>
    </div>
  );
}

export function OrderDetails({ order, actions }: { order: Order; actions?: ReactNode }) {
  return (
    <div className="admin-modal__body">
      <div className="admin-order-summary"><OrderStatusBadge status={order.status} /><PaymentStatusBadge status={order.paymentStatus} /><span>{formatDate(order.createdAt)}</span></div>
      {order.items.map((item) => (
        <div className="admin-order-product" key={item.id}>
          {item.image && <img src={item.image} alt={item.name} />}
          <div>
            <h3><Link to={`/view-details/${item.productSlug}`}>{item.name}</Link></h3>
            <p>{item.variantName} · Qty {item.quantity} · {formatMoney(item.unitPrice, order.currency)} each</p>
          </div>
          <strong>{formatMoney(item.lineTotal, order.currency)}</strong>
        </div>
      ))}
      <dl className="admin-detail-list">
        {chargeRows(order).map((row) => <div key={row.key}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
        <div><dt>Total</dt><dd><strong>{formatMoney(order.total, order.currency)}</strong></dd></div>
        <div><dt>Payment</dt><dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]}{order.paymentMethod === "COD" && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" ? " · due on delivery" : ""}</dd></div>
        {order.amountRefunded > 0 && <div><dt>Refunded</dt><dd>{formatMoney(order.amountRefunded, order.currency)}</dd></div>}
        {order.paidAt && <div><dt>Paid on</dt><dd>{formatDate(order.paidAt)}</dd></div>}
        {order.canPay && (order.status === "CANCELLED"
          ? <div><dt>Payment</dt><dd>Time ran out. You can still pay now.</dd></div>
          : order.expiresAt && <div><dt>Pay before</dt><dd>{new Date(order.expiresAt).toLocaleString()}</dd></div>)}
        <div><dt>Deliver to</dt><dd>{order.shipping.name}, {order.shipping.phone}<br />{formatAddress({ line1: order.shipping.address, line2: null, areaName: order.shipping.area, cityName: order.shipping.city, regionName: order.shipping.region, postalCode: order.shipping.postalCode, countryCode: order.shipping.country })}</dd></div>
        {order.notes && <div><dt>Notes</dt><dd>{order.notes}</dd></div>}
      </dl>
      {actions && <div className="admin-modal__actions">{actions}</div>}
    </div>
  );
}
