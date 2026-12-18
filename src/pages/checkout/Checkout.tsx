import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertTriangle, ArrowRight, LoaderCircle, Lock, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { removeFromCart, type CartItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { usePlaceOrderMutation, type CreateOrderInput } from "../../redux/fetchers/orders/orderApi";
import { apiErrorMessage } from "../../redux/api/baseApi";
import { CAR_IMAGE_FALLBACK } from "../home/components/NewArrivalCard";
import CurrencyToggle from "./CurrencyToggle";
import "./Checkout.css";

/** "Buy now" skips the cart: the product page passes the single line in router state. */
export interface CheckoutState {
  buyNow?: CartItem[];
}

/** Stripe's per-payment limit is 99,999,999 in the smallest unit (৳999,999.99 / $999,999.99). */
const STRIPE_MAX_AMOUNT = 999_999.99;

const COUNTRIES = [
  ["BD", "Bangladesh"], ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"],
  ["AU", "Australia"], ["IN", "India"], ["AE", "United Arab Emirates"], ["SA", "Saudi Arabia"],
  ["MY", "Malaysia"], ["SG", "Singapore"], ["DE", "Germany"], ["JP", "Japan"],
] as const;

const newKey = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const user = useAppSelector((state) => state.auth.user);
  const cart = useAppSelector((state) => state.shopping.cart);
  const buyNow = (location.state as CheckoutState | null)?.buyNow;
  const items = buyNow?.length ? buyNow : cart;
  const [placeOrder, { isLoading }] = usePlaceOrderMutation();
  const [error, setError] = useState("");
  // One key per distinct order attempt: retrying the same order reuses it (so the server
  // returns the order it already created), while a changed cart or address gets a new one.
  const attempt = useRef<{ payload: string; key: string } | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Checkout | AutoSphere";
    window.scrollTo({ top: 0, behavior: "auto" });
    return () => { document.title = previousTitle; };
  }, []);

  const total = items.reduce((sum, item) => sum + item.price[currency] * item.quantity, 0);
  const units = items.reduce((sum, item) => sum + item.quantity, 0);
  const overStripeLimit = total > STRIPE_MAX_AMOUNT;

  if (items.length === 0) {
    return (
      <main className="shop-page">
        <div className="shop-page__container">
          <div className="shop-empty">
            <ShoppingBag aria-hidden="true" />
            <h1>Nothing to check out yet</h1>
            <p>Add a car to your cart, or choose “Buy Now” on a car you like.</p>
            <Link className="shop-button" to="/products">Explore cars <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const body: CreateOrderInput = {
      items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      currency,
      shipping: {
        name: text("name"),
        phone: text("phone").replace(/[\s-]/g, ""),
        address: text("address"),
        city: text("city"),
        postalCode: text("postalCode") || undefined,
        country: text("country") || undefined,
      },
      notes: text("notes") || undefined,
    };
    const payload = JSON.stringify(body);
    if (attempt.current?.payload !== payload) attempt.current = { payload, key: newKey() };

    try {
      const result = await placeOrder({ body, idempotencyKey: attempt.current.key }).unwrap();
      // The order now holds the stock, so those lines leave the cart.
      if (!buyNow?.length) items.forEach((item) => dispatch(removeFromCart(item.variantId)));
      if (result.checkoutUrl) {
        toast.success(`Order ${result.order.number} created. Taking you to secure payment…`);
        window.location.assign(result.checkoutUrl);
      } else {
        toast.info(`Order ${result.order.number} created. You can pay for it from your orders.`);
        navigate("/user/order", { replace: true });
      }
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't place your order. Please try again."));
    }
  };

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        <p className="shop-page__eyebrow">Almost there</p>
        <h1>Checkout</h1>
        <p className="shop-page__intro">Tell us where to deliver, then pay securely with Stripe.</p>

        <form className="shop-layout" onSubmit={handleSubmit} aria-busy={isLoading}>
          <section className="shop-panel" aria-labelledby="shipping-title">
            <div className="shop-panel__heading"><h2 id="shipping-title">Delivery details</h2></div>
            <div className="shop-panel__body shop-form">
              <div className="shop-form__grid">
                <label className="shop-field"><span>Full name *</span><input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={user?.fullName ?? ""} /></label>
                <label className="shop-field"><span>Phone number *</span><input name="phone" type="tel" autoComplete="tel" required maxLength={20} placeholder="01XXXXXXXXX or +8801XXXXXXXXX" defaultValue={user?.phoneNumber ?? ""} /></label>
              </div>
              <label className="shop-field"><span>Address *</span><input name="address" autoComplete="street-address" required minLength={5} maxLength={300} placeholder="House, road, area" /></label>
              <div className="shop-form__grid">
                <label className="shop-field"><span>City *</span><input name="city" autoComplete="address-level2" required minLength={2} maxLength={80} defaultValue={user?.district ?? ""} /></label>
                <label className="shop-field"><span>Postal code</span><input name="postalCode" autoComplete="postal-code" maxLength={20} defaultValue={user?.postalCode ?? ""} /></label>
              </div>
              <label className="shop-field">
                <span>Country</span>
                <select name="country" defaultValue="BD" autoComplete="country">
                  {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </label>
              <label className="shop-field"><span>Notes for our team</span><textarea name="notes" maxLength={500} placeholder="Preferred delivery time, questions about the car…" /></label>
            </div>
          </section>

          <aside className="shop-panel shop-summary" aria-labelledby="checkout-summary-title">
            <div className="shop-panel__heading"><h2 id="checkout-summary-title">Your order</h2><CurrencyToggle label="Pay in" /></div>
            {items.map((item) => (
              <div className="shop-line" key={item.variantId}>
                <div className="shop-line__image"><img src={item.image ?? CAR_IMAGE_FALLBACK} alt="" loading="lazy" /></div>
                <div>
                  <p className="shop-line__name">{item.name}</p>
                  <div className="shop-line__meta">
                    {item.variantName && <span>{item.color && <span className="shop-line__swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />}{item.variantName}</span>}
                    <span>Qty {item.quantity}</span>
                  </div>
                </div>
                <p className="shop-line__price">{formatMoney(item.price[currency] * item.quantity, currency)}</p>
              </div>
            ))}
            <div className="shop-panel__body">
              <dl className="shop-summary__rows">
                <div><dt>Subtotal ({units} {units === 1 ? "car" : "cars"})</dt><dd>{formatMoney(total, currency)}</dd></div>
                <div><dt>Delivery</dt><dd>Arranged after payment</dd></div>
                <div className="shop-summary__total"><dt>Total</dt><dd>{formatMoney(total, currency)}</dd></div>
              </dl>
              {overStripeLimit && (
                <p className="shop-notice" role="note">
                  <AlertTriangle aria-hidden="true" />
                  <span>Card payments are limited to {formatMoney(STRIPE_MAX_AMOUNT, currency)} per order. {currency === "BDT" ? "Switch to USD above, or contact us to arrange payment." : "Please contact us to arrange payment for this order."}</span>
                </p>
              )}
              {error && <p className="shop-notice shop-notice--error" role="alert"><AlertTriangle aria-hidden="true" /><span>{error}</span></p>}
              <button type="submit" className="shop-button" disabled={isLoading || overStripeLimit}>
                {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Lock aria-hidden="true" />}
                {isLoading ? "Placing your order…" : `Pay ${formatMoney(total, currency)}`}
              </button>
              <p className="shop-summary__note">Your cars are reserved while you pay. The final amount is calculated by our server, and you’ll be charged only once for this order.</p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
