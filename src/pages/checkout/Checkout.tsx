import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertTriangle, ArrowRight, LoaderCircle, Lock, MapPin, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { removeFromCart, type CartItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { usePlaceOrderMutation, type CreateOrderInput } from "../../redux/fetchers/orders/orderApi";
import { apiErrorMessage } from "../../redux/api/baseApi";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";
import { useGetMyAddressesQuery } from "../../redux/fetchers/account/addressApi";
import AddressFields from "../../components/address/AddressFields";
import { emptyAddressForm, formatAddress, LABEL_NAMES, toLocationInput } from "../../components/address/addressFormat";
import { Sk } from "../../components/skeleton/Sk";
import CurrencyToggle from "./CurrencyToggle";
import "./Checkout.css";

/** "Buy now" skips the cart: the product page passes the single line in router state. */
export interface CheckoutState {
  buyNow?: CartItem[];
}

/** Stripe's per-payment limit is 99,999,999 in the smallest unit (৳999,999.99 / $999,999.99). */
const STRIPE_MAX_AMOUNT = 999_999.99;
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
