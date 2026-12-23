import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Info, LoaderCircle, PackageSearch, Search } from "lucide-react";
import { useAppSelector } from "../../redux/hooks";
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Track an order with its number, or list orders by phone number and pick one. The account
 * email is asked for too, so nobody can look up someone else's order by guessing a number.
 */
export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const accountEmail = useAppSelector((state) => state.auth.user?.email ?? "");
  const signedIn = !!accountEmail;
  const [query, setQuery] = useState(searchParams.get("order") ?? "");
  const [email, setEmail] = useState(accountEmail);
  const [formError, setFormError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [track, { data: orders, error, isLoading, reset }] = useTrackOrderMutation();
  const autoTracked = useRef(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Track your order | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  const run = async (value: string, address: string) => {
    try {
      const found = await track({ query: value, email: address }).unwrap();
      setSelected(found.length === 1 ? found[0].number : null);
      if (/^(AS[-\s]?)?\d+$/i.test(value)) setSearchParams({ order: value.toUpperCase() }, { replace: true });
    } catch {
      setSelected(null);
    }
  };

  // Opened from an order page ("Track order") while signed in: show it straight away.
  useEffect(() => {
    if (autoTracked.current || !accountEmail || !searchParams.get("order")) return;
    autoTracked.current = true;
    void run(searchParams.get("order")!, accountEmail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountEmail]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    const address = email.trim();
    if (!value) return setFormError("Enter your order number or phone number");
    if (!EMAIL_RE.test(address)) return setFormError("Enter the email address of your account");
    setFormError("");
    void run(value, address);
  };

  const message = formError || (error ? apiErrorMessage(error, "We couldn't look up your order. Please try again.") : "");
  const current = orders?.find((order) => order.number === selected);

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        <header className="track-hero">
          <p className="shop-page__eyebrow">Order tracking</p>
          <h1>Track your order</h1>
          <p className="shop-page__intro">Enter your order number (like AS-1024), or the phone number you used for the order, with your account email. We'll show where your car is.</p>
        </header>

        <form className="shop-panel track-form" onSubmit={submit} noValidate>
          <label className="shop-field">
            <span>Order number or phone number</span>
            <input value={query} onChange={(event) => { setQuery(event.target.value); if (orders || error) reset(); }} placeholder="AS-1024 or 01XXXXXXXXX" autoComplete="off" maxLength={40} aria-invalid={!!formError && !query.trim()} />
          </label>
          <label className="shop-field">
            <span>Account email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" maxLength={254} readOnly={signedIn} aria-invalid={!!formError && !!query.trim()} />
          </label>
          <button type="submit" className="shop-button" disabled={isLoading}>
            {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Search aria-hidden="true" />}Track order
          </button>
          {message ? (
            <p className="shop-notice shop-notice--error" role="alert"><Info aria-hidden="true" />{message}</p>
          ) : (
            <p className="track-form__hint">{signedIn ? "Signed in: we use your account email." : "A phone number lists every order sent to it, so you can pick the one you want."}</p>
          )}
        </form>

        {orders && (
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
            {current && <TrackedOrderCard order={current} signedIn={signedIn} />}
          </div>
        )}

        {!orders && !isLoading && (
          <div className="shop-empty" style={{ marginTop: 28, borderStyle: "solid" }}>
            <PackageSearch aria-hidden="true" />
            <h2>Where's my car?</h2>
            <p>Your order number is in your confirmation email and in {signedIn ? <Link to="/user/order" style={{ color: "var(--shop-accent)" }}>My Orders</Link> : "My Orders"}.</p>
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
  if (order.status === "PENDING") return "This order is waiting for payment. Sign in and open My Orders to pay for it.";
  if (order.paymentMethod === "COD") return `Our team will call you to arrange delivery. Please keep ${total} ready to pay in cash.`;
  return "Your payment is confirmed. Our team will call you to arrange delivery.";
}

function TrackedOrderCard({ order, signedIn }: { order: TrackedOrder; signedIn: boolean }) {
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
        <span>{trackingNote(order)} {signedIn && <Link to="/user/order">Open My Orders</Link>}</span>
      </p>
    </article>
  );
}
