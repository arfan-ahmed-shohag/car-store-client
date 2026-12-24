import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Info, LoaderCircle, LogIn, PackageSearch, Search } from "lucide-react";
import { useAppSelector } from "../../redux/hooks";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { useTrackOrderMutation } from "../../redux/fetchers/orders/orderApi";
import { formatMoney } from "../../redux/fetchers/currency/currencySlice";
import { apiErrorMessage } from "../../redux/api/baseApi";
import type { TrackedOrder } from "../../types/api";
import { PAYMENT_METHOD_LABEL } from "../../utils/orderCharges";
import { formatDate, orderProgress } from "../../utils/orderProgress";
import OrderChip from "./OrderChip";
import OrderTimeline from "./OrderTimeline";
import "../checkout/Checkout.css";
import "./OrderTracking.css";

/**
 * Track one of your own orders with its number, or list them by phone number and pick one.
 * Order numbers, emails and phone numbers aren't secrets, so tracking needs a signed-in
 * account and the API only ever searches that account's orders.
 */
export default function TrackOrder() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const signedIn = !!useAppSelector(currentToken);
  const [query, setQuery] = useState(searchParams.get("order") ?? "");
  const [formError, setFormError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [track, { data: orders, error, isLoading, reset }] = useTrackOrderMutation();
  const autoTracked = useRef(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Track your order | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  const run = async (value: string) => {
    try {
      const found = await track({ query: value }).unwrap();
      setSelected(found.length === 1 ? found[0].number : null);
      if (/^(AS[-\s]?)?\d+$/i.test(value)) setSearchParams({ order: value.toUpperCase() }, { replace: true });
    } catch {
      setSelected(null);
    }
  };

  // Opened from an order page ("Track order") while signed in: show it straight away.
  useEffect(() => {
    if (autoTracked.current || !signedIn || !searchParams.get("order")) return;
    autoTracked.current = true;
    void run(searchParams.get("order")!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) return setFormError("Enter your order number or phone number");
    setFormError("");
    void run(value);
  };

  const message = formError || (error ? apiErrorMessage(error, "We couldn't look up your order. Please try again.") : "");
  const current = orders?.find((order) => order.number === selected);

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        <header className="track-hero">
          <p className="shop-page__eyebrow">Order tracking</p>
          <h1>Track your order</h1>
          <p className="shop-page__intro">{signedIn ? "Enter your order number (like AS-1024), or the phone number you used for the order. We'll show where your car is." : "Sign in to see where your car is. Order progress is only shown to the account that placed the order."}</p>
        </header>

        {!signedIn && (
          <div className="shop-empty" style={{ marginTop: 28, borderStyle: "solid" }}>
            <PackageSearch aria-hidden="true" />
            <h2>Sign in to track your order</h2>
            <p>To keep your orders private, tracking is only available from your own account.</p>
            <Link className="shop-button" style={{ width: "auto", paddingInline: 22 }} to="/login" state={{ from: location }}><LogIn aria-hidden="true" />Sign in</Link>
          </div>
        )}

        {signedIn && <form className="shop-panel track-form" onSubmit={submit} noValidate>
          <label className="shop-field">
            <span>Order number or phone number</span>
            <input value={query} onChange={(event) => { setQuery(event.target.value); if (orders || error) reset(); }} placeholder="AS-1024 or 01XXXXXXXXX" autoComplete="off" maxLength={40} aria-invalid={!!formError} />
          </label>
          <button type="submit" className="shop-button" disabled={isLoading}>
            {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Search aria-hidden="true" />}Track order
          </button>
          {message ? (
            <p className="shop-notice shop-notice--error" role="alert"><Info aria-hidden="true" />{message}</p>
          ) : (
            <p className="track-form__hint">Only your own orders are searched. A phone number lists every order you sent to it, so you can pick the one you want.</p>
          )}
        </form>}

        {signedIn && orders && (
          <div className="track-results">
            {orders.length > 1 && (
              <section className="shop-panel track-picker" aria-label="Your orders">
                <p>We found {orders.length} orders. Choose one to see its progress.</p>
                {orders.map((order) => (
                  <button key={order.number} type="button" className="track-pick" aria-pressed={order.number === selected} onClick={() => setSelected(order.number)}>
                    {order.items[0]?.image ? <img src={order.items[0].image} alt="" loading="lazy" /> : <i className="track-pick__blank" aria-hidden="true" />}
                    <span>
                      <strong>Order {order.number}</strong>
                      <small>{formatDate(order.createdAt)} · {order.items.map((item) => item.name).join(", ")}</small>
                    </span>
                    <span className="track-pick__side">
                      <OrderChip order={order} />
                      <small>{formatMoney(order.total, order.currency)}</small>
                    </span>
                  </button>
                ))}
              </section>
            )}
            {current && <TrackedOrderCard order={current} />}
          </div>
        )}

        {signedIn && !orders && !isLoading && (
          <div className="shop-empty" style={{ marginTop: 28, borderStyle: "solid" }}>
            <PackageSearch aria-hidden="true" />
            <h2>Where's my car?</h2>
            <p>Your order number is in your confirmation email and in <Link to="/user/order" style={{ color: "var(--shop-accent)" }}>My Orders</Link>.</p>
          </div>
        )}
      </div>
    </main>
  );
}

function trackingNote(order: TrackedOrder) {
  const total = formatMoney(order.total, order.currency);
  if (order.status === "CANCELLED") return "This order is closed. If you think this is a mistake, contact our team with your order number.";
  if (order.status === "DELIVERED") return "Your car has been delivered. Enjoy the drive! You can review it from your account.";
  if (order.status === "SHIPPED") return `Your car is on the way${order.destination ? ` to ${order.destination}` : ""}. Our team will call you before they arrive.`;
  if (order.status === "PENDING") return "This order is waiting for payment. Open My Orders to pay for it.";
  if (order.paymentMethod === "COD") return `Our team will call you to arrange delivery. Please keep ${total} ready to pay in cash.`;
  return "Your payment is confirmed. Our team will call you to arrange delivery.";
}

function TrackedOrderCard({ order }: { order: TrackedOrder }) {
  const cashDue = order.paymentMethod === "COD" && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED";
  return (
    <article className="shop-panel" aria-live="polite">
      <header className="track-detail__head">
        <div>
          <h2>Order {order.number}</h2>
          <p>Placed {formatDate(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? "car" : "cars"} · {PAYMENT_METHOD_LABEL[order.paymentMethod]}</p>
        </div>
        <OrderChip order={order} />
      </header>
      <div className="track-detail__timeline">
        <OrderTimeline steps={orderProgress(order)} />
      </div>
      <div className="track-detail__body">
        <div>
          {order.items.map((item) => (
            <div key={`${item.productSlug}-${item.variantName}`} className="shop-line">
              <div className="shop-line__image">{item.image && <img src={item.image} alt="" loading="lazy" />}</div>
              <div>
                <p className="shop-line__name"><Link to={`/view-details/${item.productSlug}`}>{item.name}</Link></p>
                <p className="shop-line__meta">
                  {item.variantName && <span>{item.color && <i className="shop-line__swatch" style={{ background: item.color }} aria-hidden="true" />}{item.variantName}</span>}
                  <span>Qty {item.quantity}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="track-detail__facts">
          <dl className="order-done__facts">
            {order.destination && <div><dt>Delivering to</dt><dd>{order.destination}</dd></div>}
            <div><dt>{cashDue ? "To pay on delivery" : "Order total"}</dt><dd>{formatMoney(order.total, order.currency)}</dd></div>
            <div><dt>Payment</dt><dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</dd></div>
          </dl>
        </div>
      </div>
      <p className="track-detail__note">
        <Info aria-hidden="true" />
        <span>{trackingNote(order)} <Link to="/user/order">Open My Orders</Link></span>
      </p>
    </article>
  );
}
