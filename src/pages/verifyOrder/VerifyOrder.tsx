import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertTriangle, ArrowRight, Banknote, CalendarDays, Car, CheckCircle2, Clock, CreditCard, FileDown, LoaderCircle, MapPin, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useCancelMyOrderMutation, useGetCheckoutResultQuery, useGetOrderQuery, usePayOrderMutation } from "../../redux/fetchers/orders/orderApi";
import { formatMoney } from "../../redux/fetchers/currency/currencySlice";
import { apiErrorMessage } from "../../redux/api/baseApi";
import type { Order } from "../../types/api";
import { chargeRows, PAYMENT_METHOD_LABEL } from "../../utils/orderCharges";
import { formatDateTime, orderProgress } from "../../utils/orderProgress";
import { useInvoiceDownload } from "../../utils/useInvoiceDownload";
import OrderChip from "../orderTracking/OrderChip";
import OrderTimeline from "../orderTracking/OrderTimeline";
import "../checkout/Checkout.css";
import "../orderTracking/OrderTracking.css";

const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Stripe confirms most payments within seconds; stop checking after about half a minute. */
const MAX_POLLS = 10;
/** The API may be briefly unreachable (deploy, restart, flaky network): retry for about 20 seconds. */
const MAX_RETRIES = 6;
const RETRY_DELAY_MS = 3000;

/** Network failures, timeouts and 5xx are worth retrying; 4xx answers are final. */
function isTransient(error: unknown) {
  const status = (error as { status?: unknown } | undefined)?.status;
  return status === "FETCH_ERROR" || status === "TIMEOUT_ERROR" || (typeof status === "number" && status >= 500);
}

/**
 * Stripe sends customers here after paying (?session_id=…) or after leaving the payment
 * page (?order_id=…&cancelled=1). The page only shows what the server reports: an order
 * counts as paid once Stripe has confirmed it, never because of this URL.
 */
export default function VerifyOrder() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const orderId = searchParams.get("order_id") ?? "";
  const validSession = SESSION_RE.test(sessionId);
  const validOrder = UUID_RE.test(orderId);
  const [polls, setPolls] = useState(0);
  const [stillUnpaid, setStillUnpaid] = useState(false);

  const result = useGetCheckoutResultQuery(sessionId, {
    skip: !validSession,
    pollingInterval: validSession && stillUnpaid && polls < MAX_POLLS ? 3000 : 0,
    refetchOnMountOrArgChange: true,
  });
  const cancelled = useGetOrderQuery(orderId, { skip: validSession || !validOrder, refetchOnMountOrArgChange: true });
  const query = validSession ? result : cancelled;
  const order = query.currentData;
  const [retries, setRetries] = useState(0);
  const { refetch } = query;
  const retrying = query.isError && isTransient(query.error) && retries < MAX_RETRIES;

  useEffect(() => {
    if (!retrying) return;
    const timer = window.setTimeout(() => { setRetries((count) => count + 1); refetch(); }, RETRY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [retrying, retries, refetch]);

  useEffect(() => {
    if (!validSession || !result.currentData) return;
    const unpaid = result.currentData.paymentStatus === "UNPAID" && result.currentData.status === "PENDING";
    setStillUnpaid(unpaid);
    if (unpaid) setPolls((count) => count + 1);
  }, [validSession, result.currentData, result.fulfilledTimeStamp]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Your order | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  if (!validSession && !validOrder) {
    return <Shell icon={<AlertTriangle aria-hidden="true" />} title="We couldn't find that order" text="This link is incomplete. You can see all of your orders in your account." />;
  }
  if (query.isLoading || retrying) {
    return <Shell icon={<LoaderCircle className="animate-spin" aria-hidden="true" />} title="Checking your payment…" text="This only takes a moment." />;
  }
  if (query.isError || !order) {
    return <Shell icon={<AlertTriangle aria-hidden="true" />} title="We couldn't load this order" text={apiErrorMessage(query.error, "Please try again, or check your orders in your account.")} retry={() => { setRetries(0); query.refetch(); }} />;
  }

  return <OrderResult order={order} cameBackFromStripe={validSession} checking={validSession && stillUnpaid && polls < MAX_POLLS} />;
}

function OrderResult({ order, cameBackFromStripe, checking }: { order: Order; cameBackFromStripe: boolean; checking: boolean }) {
  const [payOrder, { isLoading: paying }] = usePayOrderMutation();
  const [cancelOrder, { isLoading: cancelling }] = useCancelMyOrderMutation();
  const { download, downloadingId } = useInvoiceDownload();
  const paid = order.paymentStatus === "PAID";

  const pay = async () => {
    try {
      const { checkoutUrl } = await payOrder(order.id).unwrap();
      window.location.assign(checkoutUrl);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't open the payment page. Please try again."));
    }
  };
  const cancel = async () => {
    try {
      await cancelOrder(order.id).unwrap();
      toast.success(`Order ${order.number} was cancelled.`);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't cancel this order. Please try again."));
    }
  };

  const cash = order.paymentMethod === "COD";
  let tone: "success" | "waiting" | "stopped" = "waiting";
  let icon = <Clock aria-hidden="true" />;
  let title = "Your order is waiting for payment";
  let text = order.expiresAt ? `We're holding your cars until ${formatDateTime(order.expiresAt)}.` : "";
  if (cash && order.status === "CANCELLED") {
    tone = "stopped";
    icon = <XCircle aria-hidden="true" />;
    title = "This order was cancelled";
    text = "Nothing was charged and the cars were released. You can place a new order any time.";
  } else if (order.status === "DELIVERED") {
    tone = "success";
    icon = <CheckCircle2 aria-hidden="true" />;
    title = cash ? "Delivered and paid" : "Your car has been delivered";
    text = "Enjoy your new car! You can leave a review from your account.";
  } else if (cash) {
    tone = "success";
    icon = <CheckCircle2 aria-hidden="true" />;
    title = "Thank you! Your order is confirmed";
    text = `You'll pay ${formatMoney(order.total, order.currency)} in cash when the car is delivered. Our team will contact you to arrange delivery.`;
  } else if (paid) {
    tone = "success";
    icon = <CheckCircle2 aria-hidden="true" />;
    title = "Thank you! Your payment was successful";
    text = "We've received your payment and our team will contact you about delivery.";
  } else if (checking) {
    icon = <LoaderCircle className="animate-spin" aria-hidden="true" />;
    title = "Confirming your payment…";
    text = "Stripe is confirming your payment. This page updates on its own.";
  } else if (order.canPay && order.status === "CANCELLED") {
    title = "Your payment time ran out";
    text = "You can still pay for this order. We'll hold the cars for you again if they're still available at the same price.";
  } else if (order.paymentStatus === "REFUNDED" || order.paymentStatus === "PARTIALLY_REFUNDED") {
    tone = "stopped";
    icon = <CreditCard aria-hidden="true" />;
    title = "This order was refunded";
    text = "The refund goes back to your original payment method.";
  } else if (order.status === "CANCELLED" || order.paymentStatus === "EXPIRED") {
    tone = "stopped";
    icon = <XCircle aria-hidden="true" />;
    title = "This order is no longer active";
    text = "It was cancelled or its payment time ran out, and the cars were released. You can place a new order any time.";
  } else if (!cameBackFromStripe) {
    title = "Payment not completed";
    text = `You left the payment page before paying. ${text}`;
  }

  const active = order.status !== "CANCELLED" && order.status !== "DELIVERED";
  const cashDue = cash && order.paymentStatus === "UNPAID";
  const { shipping } = order;
  const place = [shipping.area, shipping.city, shipping.region, shipping.postalCode].filter(Boolean).join(", ");
  const nextSteps = cash
    ? ["Our team calls you to confirm the delivery date and time.", `Keep ${formatMoney(order.total, order.currency)} ready to pay in cash when the car arrives.`, "Check the car and its papers before you pay."]
    : ["Our team calls you to confirm the delivery date and time.", "We prepare the car, its papers and a final inspection.", "Bring a photo ID to receive your car."];

  return (
    <main className="shop-page order-done">
      <div className="shop-page__container">
        <section className={`order-done__hero is-${tone}`} aria-live="polite">
          <span className="order-done__badge">{icon}</span>
          <p className="shop-page__eyebrow">Order {order.number}</p>
          <h1>{title}</h1>
          {text && <p className="order-done__lead">{text}</p>}
          <ul className="order-done__meta">
            <li><CalendarDays aria-hidden="true" />Placed {formatDateTime(order.createdAt)}</li>
            <li><Car aria-hidden="true" />{order.itemCount} {order.itemCount === 1 ? "car" : "cars"}</li>
            <li>{cash ? <Banknote aria-hidden="true" /> : <CreditCard aria-hidden="true" />}{PAYMENT_METHOD_LABEL[order.paymentMethod]}</li>
          </ul>
          <div className="order-done__actions">
            {order.canPay && !checking && (
              <button type="button" className="shop-button" onClick={pay} disabled={paying}>
                {paying ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <CreditCard aria-hidden="true" />}Pay now
              </button>
            )}
            {(order.status === "PROCESSING" || order.status === "SHIPPED") && (
              <Link className="shop-button" to={`/track-order?order=${encodeURIComponent(order.number)}`}><MapPin aria-hidden="true" />Track order</Link>
            )}
            {order.status === "DELIVERED" && (
              <Link className="shop-button" to="/user/review"><Star aria-hidden="true" />Write a review</Link>
            )}
            {order.hasInvoice && (
              <button type="button" className={order.status === "CANCELLED" ? "shop-button" : "shop-button shop-button--secondary"} onClick={() => download(order)} disabled={downloadingId === order.id}>
                {downloadingId === order.id ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <FileDown aria-hidden="true" />}Download invoice
              </button>
            )}
            <Link className="shop-button shop-button--secondary" to="/user/order">View my orders <ArrowRight aria-hidden="true" /></Link>
            {order.canCancel && !checking && (
              <button type="button" className="shop-button shop-button--secondary" onClick={cancel} disabled={cancelling}>Cancel order</button>
            )}
          </div>
        </section>

        <section className="shop-panel order-done__progress" aria-label="Order progress">
          <OrderTimeline steps={orderProgress(order)} />
        </section>

        <div className="order-done__grid">
          <section className="shop-panel">
            <div className="shop-panel__heading">
              <h2>Your order</h2>
              <OrderChip order={order} />
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="shop-line">
                <div className="shop-line__image">{item.image && <img src={item.image} alt="" loading="lazy" />}</div>
                <div>
                  <p className="shop-line__name"><Link to={`/view-details/${item.productSlug}`}>{item.name}</Link></p>
                  <p className="shop-line__meta">
                    {item.variantName && <span>{item.color && <i className="shop-line__swatch" style={{ background: item.color }} aria-hidden="true" />}{item.variantName}</span>}
                    <span>Qty {item.quantity}</span>
                  </p>
                </div>
                <p className="shop-line__price">{formatMoney(item.lineTotal, order.currency)}</p>
              </div>
            ))}
            <dl className="shop-summary__rows order-done__totals">
              {chargeRows(order).map((row) => (
                <div key={row.key} className={row.key === "discount" ? "shop-summary__discount" : undefined}><dt>{row.label}</dt><dd>{row.value}</dd></div>
              ))}
              <div className="shop-summary__total"><dt>{cashDue && order.status !== "CANCELLED" ? "To pay on delivery" : "Total"}</dt><dd>{formatMoney(order.total, order.currency)}</dd></div>
            </dl>
          </section>

          <aside className="order-done__aside">
            <section className="shop-panel">
              <div className="shop-panel__heading"><h2>Delivery</h2></div>
              <dl className="order-done__facts shop-panel__body">
                <div><dt>Deliver to</dt><dd>{shipping.name}<br />{shipping.phone}</dd></div>
                <div><dt>Address</dt><dd>{shipping.address}{place && <><br />{place}</>}</dd></div>
                {order.notes && <div><dt>Notes</dt><dd>{order.notes}</dd></div>}
              </dl>
            </section>
            {active && order.status !== "PENDING" && (
              <section className="shop-panel">
                <div className="shop-panel__heading"><h2>What happens next</h2></div>
                <ul className="order-done__next shop-panel__body">
                  {nextSteps.map((step) => <li key={step}><CheckCircle2 aria-hidden="true" />{step}</li>)}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

function Shell({ icon, title, text, retry }: { icon: React.ReactNode; title: string; text: string; retry?: () => void }) {
  return (
    <main className="shop-page" aria-busy={!retry}>
      <div className="shop-page__container">
        <div className="shop-empty" role="status">
          {icon}
          <h1>{title}</h1>
          <p>{text}</p>
          <div className="shop-empty__actions">
            {retry && <button type="button" className="shop-button" onClick={retry}>Try again</button>}
            <Link className="shop-button shop-button--secondary" to="/user/order">My orders</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
