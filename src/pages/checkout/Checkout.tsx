import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertTriangle, ArrowRight, Banknote, CreditCard, LoaderCircle, Lock, MapPin, Plus, ShoppingBag, Tag, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { removeFromCart, type CartItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { usePlaceOrderMutation, useQuoteOrderMutation, type CreateOrderInput } from "../../redux/fetchers/orders/orderApi";
import { apiErrorMessage } from "../../redux/api/baseApi";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";
import { useGetMyAddressesQuery } from "../../redux/fetchers/account/addressApi";
import AddressFields from "../../components/address/AddressFields";
import { emptyAddressForm, formatAddress, LABEL_NAMES, toLocationInput } from "../../components/address/addressFormat";
import { Sk } from "../../components/skeleton/Sk";
import { chargeRows } from "../../utils/orderCharges";
import type { OrderQuote, PaymentMethod } from "../../types/api";
import CurrencyToggle from "./CurrencyToggle";
import "./Checkout.css";

/** "Buy now" skips the cart: the product page passes the single line in router state. */
export interface CheckoutState {
  buyNow?: CartItem[];
}

/** The address book's size limit (the API enforces it too). */
const MAX_ADDRESSES = 10;
const NEW_ADDRESS = "new";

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
  const { data: addresses = [], isLoading: addressesLoading } = useGetMyAddressesQuery();
  // Until the customer picks, the default address (or the newest one) is used; with none, a new address.
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? NEW_ADDRESS;
  const [newAddress, setNewAddress] = useState(() => emptyAddressForm(user?.fullName ?? "", user?.phoneNumber ?? ""));
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("STRIPE");
  // Every amount on this page comes from the server's quote; the cart's own prices are only shown per line.
  const [requestQuote] = useQuoteOrderMutation();
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>();
  const [couponError, setCouponError] = useState("");
  const [applying, setApplying] = useState(false);
  const latestQuote = useRef(0);
  const lineKey = JSON.stringify(items.map((item) => [item.variantId, item.quantity]));

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Checkout | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  /** Prices the cart on the server. Only the newest request may update the page. */
  const fetchQuote = useCallback(async (couponCode?: string): Promise<{ ok: true } | { ok: false; message: string } | null> => {
    const id = ++latestQuote.current;
    try {
      const next = await requestQuote({ items: JSON.parse(lineKey).map(([variantId, quantity]: [string, number]) => ({ variantId, quantity })), currency, couponCode }).unwrap();
      if (id !== latestQuote.current) return null;
      setQuote(next);
      setQuoteError("");
      return { ok: true };
    } catch (err) {
      if (id !== latestQuote.current) return null;
      return { ok: false, message: apiErrorMessage(err, "We couldn't price your order. Please try again.") };
    }
  }, [requestQuote, lineKey, currency]);

  // Re-price whenever the cars or the currency change. If an applied coupon no longer fits
  // (say, a minimum spend in the other currency), it's removed and the reason shown.
  const appliedCoupon = useRef(coupon);
  appliedCoupon.current = coupon;
  useEffect(() => {
    if (lineKey === "[]") return;
    let active = true;
    (async () => {
      setQuoting(true);
      const code = appliedCoupon.current;
      const first = await fetchQuote(code);
      if (first && !first.ok && code) {
        const plain = await fetchQuote(undefined);
        if (!active) return;
        if (plain?.ok) { setCoupon(undefined); setCouponError(first.message); }
        else if (plain) setQuoteError(plain.message);
      } else if (first && !first.ok) setQuoteError(first.message);
      if (active) setQuoting(false);
    })();
    return () => { active = false; };
  }, [fetchQuote, lineKey]);

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return setCouponError("Enter a coupon code.");
    setApplying(true);
    setCouponError("");
    const result = await fetchQuote(code);
    setApplying(false);
    if (!result) return;
    if (result.ok) { setCoupon(code); setCouponInput(""); }
    else setCouponError(result.message);
  };
  const removeCoupon = async () => {
    setCoupon(undefined);
    setCouponError("");
    setQuoting(true);
    const result = await fetchQuote(undefined);
    if (result && !result.ok) setQuoteError(result.message);
    setQuoting(false);
  };

  const units = items.reduce((sum, item) => sum + item.quantity, 0);
  const available = quote?.paymentMethods;
  // Fall back to the other method when the chosen one can't take this order.
  const payment: PaymentMethod = available && !available[method] && available[method === "STRIPE" ? "COD" : "STRIPE"] ? (method === "STRIPE" ? "COD" : "STRIPE") : method;
  const noMethod = !!available && !available.STRIPE && !available.COD;
  const canSubmit = !!quote && !quoting && !applying && !noMethod;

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
      shipping: selected !== NEW_ADDRESS
        ? { addressId: selected }
        : {
            ...toLocationInput(newAddress),
            name: newAddress.recipientName.trim(),
            phone: newAddress.phone.replace(/[\s-]/g, ""),
            line1: newAddress.line1.trim(),
            line2: newAddress.line2.trim() || undefined,
            saveAddress: saveAddress && addresses.length < MAX_ADDRESSES,
          },
      notes: text("notes") || undefined,
      couponCode: coupon,
      paymentMethod: payment,
    };
    const payload = JSON.stringify(body);
    if (attempt.current?.payload !== payload) attempt.current = { payload, key: newKey() };

    try {
      const result = await placeOrder({ body, idempotencyKey: attempt.current.key }).unwrap();
      // The order now holds the stock, so those lines leave the cart.
      if (!buyNow?.length) items.forEach((item) => dispatch(removeFromCart(item.variantId)));
      if (result.order.paymentMethod === "COD") {
        toast.success(`Order ${result.order.number} placed. You'll pay ${formatMoney(result.order.total, result.order.currency)} on delivery.`);
        navigate(`/verify-order?order_id=${result.order.id}`, { replace: true });
      } else if (result.checkoutUrl) {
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
        <p className="shop-page__intro">Tell us where to deliver, then pay online or in cash on delivery.</p>

        <form className="shop-layout" onSubmit={handleSubmit} aria-busy={isLoading}>
          <section className="shop-panel" aria-labelledby="shipping-title">
            <div className="shop-panel__heading"><h2 id="shipping-title">Delivery details</h2></div>
            <div className="shop-panel__body shop-form">
              {addressesLoading ? (
                <div className="shop-addresses" aria-hidden="true"><Sk className="sk-fill" style={{ height: 76 }} /><Sk className="sk-fill" style={{ height: 76 }} /></div>
              ) : addresses.length > 0 && (
                <div className="shop-addresses" role="radiogroup" aria-label="Delivery address">
                  {addresses.map((address) => (
                    <label key={address.id} className={`shop-address${selected === address.id ? " is-selected" : ""}`}>
                      <input type="radio" name="addressChoice" checked={selected === address.id} onChange={() => setPicked(address.id)} />
                      <MapPin aria-hidden="true" />
                      <span>
                        <strong>{address.recipientName} <em>{LABEL_NAMES[address.label]}{address.isDefault ? " · Default" : ""}</em></strong>
                        <small>{formatAddress(address)}</small>
                        <small>{address.phone}</small>
                      </span>
                    </label>
                  ))}
                  <label className={`shop-address${selected === NEW_ADDRESS ? " is-selected" : ""}`}>
                    <input type="radio" name="addressChoice" checked={selected === NEW_ADDRESS} onChange={() => setPicked(NEW_ADDRESS)} />
                    <Plus aria-hidden="true" />
                    <span><strong>Deliver to a new address</strong></span>
                  </label>
                </div>
              )}
              {!addressesLoading && selected === NEW_ADDRESS && (
                <>
                  <AddressFields value={newAddress} onChange={setNewAddress} fieldClass="shop-field" rowClass="shop-form__grid" disabled={isLoading} />
                  {addresses.length < MAX_ADDRESSES && (
                    <label className="shop-check"><input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} /><span>Save this address to my account</span></label>
                  )}
                </>
              )}
              <label className="shop-field"><span>Notes for our team</span><textarea name="notes" maxLength={500} placeholder="Preferred delivery time, questions about the car…" /></label>
            </div>

            <div className="shop-panel__heading shop-panel__heading--inner"><h2 id="payment-title">Payment method</h2></div>
            <div className="shop-panel__body">
              <div className="shop-addresses" role="radiogroup" aria-labelledby="payment-title">
                <label className={`shop-address shop-payment${payment === "STRIPE" ? " is-selected" : ""}${available && !available.STRIPE ? " is-disabled" : ""}`}>
                  <input type="radio" name="paymentMethod" checked={payment === "STRIPE"} disabled={!!available && !available.STRIPE} onChange={() => setMethod("STRIPE")} />
                  <CreditCard aria-hidden="true" />
                  <span>
                    <strong>Pay online now</strong>
                    <small>{available && !available.STRIPE ? `Online payment is limited to ${formatMoney(999_999.99, currency)} per order.` : "Card, secured by Stripe. Your cars are reserved while you pay."}</small>
                  </span>
                </label>
                <label className={`shop-address shop-payment${payment === "COD" ? " is-selected" : ""}${available && !available.COD ? " is-disabled" : ""}`}>
                  <input type="radio" name="paymentMethod" checked={payment === "COD"} disabled={!!available && !available.COD} onChange={() => setMethod("COD")} />
                  <Banknote aria-hidden="true" />
                  <span>
                    <strong>Cash on delivery</strong>
                    <small>{available && !available.COD ? "Not available right now." : "Pay in cash when the car is delivered to you."}</small>
                  </span>
                </label>
              </div>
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
              <div className="shop-coupon">
                {coupon && quote?.coupon ? (
                  <div className="shop-coupon__applied">
                    <Tag aria-hidden="true" />
                    <span>
                      <strong>{quote.coupon.code}</strong>
                      <small>{quote.coupon.description || (quote.coupon.productName ? `Applied to ${quote.coupon.productName}` : "Coupon applied")}</small>
                    </span>
                    <button type="button" onClick={removeCoupon} aria-label={`Remove coupon ${quote.coupon.code}`} title="Remove coupon" disabled={isLoading}><X aria-hidden="true" /></button>
                  </div>
                ) : (
                  <div className="shop-coupon__form">
                    <label className="sr-only" htmlFor="coupon-code">Coupon code</label>
                    <input
                      id="coupon-code"
                      value={couponInput}
                      onChange={(event) => { setCouponInput(event.target.value); setCouponError(""); }}
                      onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void applyCoupon(); } }}
                      placeholder="Coupon code"
                      maxLength={40}
                      autoComplete="off"
                      aria-invalid={!!couponError}
                      aria-describedby={couponError ? "coupon-error" : undefined}
                    />
                    <button type="button" className="shop-button shop-button--secondary" onClick={applyCoupon} disabled={applying || !couponInput.trim()}>
                      {applying ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}Apply
                    </button>
                  </div>
                )}
                {couponError && <p id="coupon-error" className="shop-coupon__error" role="alert">{couponError}</p>}
              </div>

              {quote ? (
                <dl className="shop-summary__rows" aria-busy={quoting}>
                  {chargeRows({ ...quote, couponCode: quote.coupon?.code }).map((row) => (
                    <div key={row.key} className={row.key === "discount" ? "shop-summary__discount" : undefined}>
                      <dt>{row.key === "subtotal" ? `Subtotal (${units} ${units === 1 ? "car" : "cars"})` : row.label}</dt><dd>{row.value}</dd>
                    </div>
                  ))}
                  {quote.deliveryFee > 0 && quote.freeDeliveryOver !== null && (
                    <p className="shop-summary__hint"><Truck aria-hidden="true" />Free delivery on orders over {formatMoney(quote.freeDeliveryOver, currency)}</p>
                  )}
                  <div className="shop-summary__total"><dt>Total</dt><dd>{formatMoney(quote.total, currency)}</dd></div>
                </dl>
              ) : quoteError ? null : (
                <div className="shop-summary__rows" aria-hidden="true"><Sk style={{ height: 16 }} /><Sk style={{ height: 16 }} /><Sk style={{ height: 22 }} /></div>
              )}
              {quoteError && <p className="shop-notice shop-notice--error" role="alert"><AlertTriangle aria-hidden="true" /><span>{quoteError}</span></p>}
              {noMethod && (
                <p className="shop-notice" role="note"><AlertTriangle aria-hidden="true" /><span>This order is over the online payment limit and cash on delivery is unavailable. Please contact us to complete it.</span></p>
              )}
              {error && <p className="shop-notice shop-notice--error" role="alert"><AlertTriangle aria-hidden="true" /><span>{error}</span></p>}
              <button type="submit" className="shop-button" disabled={isLoading || !canSubmit}>
                {isLoading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : payment === "COD" ? <Truck aria-hidden="true" /> : <Lock aria-hidden="true" />}
                {isLoading ? "Placing your order…" : !quote ? "Calculating your total…" : payment === "COD" ? `Place order · ${formatMoney(quote.total, currency)}` : `Pay ${formatMoney(quote.total, currency)}`}
              </button>
              <p className="shop-summary__note">
                {payment === "COD"
                  ? "Your cars are reserved as soon as you place the order. You pay in cash when they are delivered."
                  : "Your cars are reserved while you pay. The final amount is calculated by our server, and you’ll be charged only once for this order."}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
