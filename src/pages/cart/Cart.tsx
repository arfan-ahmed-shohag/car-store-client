import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { MAX_QUANTITY_PER_ITEM, removeFromCart, setCartQuantity } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { CAR_IMAGE_FALLBACK } from "../home/components/NewArrivalCard";
import CurrencyToggle from "../checkout/CurrencyToggle";
import "../checkout/Checkout.css";

export default function Cart() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cart = useAppSelector((state) => state.shopping.cart);
  const currency = useAppSelector(selectCurrency);
  const token = useAppSelector(currentToken);
  const subtotal = cart.reduce((sum, item) => sum + item.price[currency] * item.quantity, 0);
  const units = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Your cart | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  const checkout = () => {
    if (token) navigate("/checkout");
    else navigate("/login", { state: { from: "/checkout" } });
  };

  if (cart.length === 0) {
    return (
      <main className="shop-page">
        <div className="shop-page__container">
          <div className="shop-empty">
            <ShoppingBag aria-hidden="true" />
            <h1>Your cart is empty</h1>
            <p>Browse our collection and add the car you love. It will wait for you here.</p>
            <Link className="shop-button" to="/products">Explore cars <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        <p className="shop-page__eyebrow">Your selection</p>
        <h1>Shopping cart</h1>
        <p className="shop-page__intro">{units} {units === 1 ? "car" : "cars"} ready for checkout.</p>

        <div className="shop-layout">
          <section className="shop-panel" aria-labelledby="cart-items-title">
            <div className="shop-panel__heading"><h2 id="cart-items-title">Cars in your cart</h2><CurrencyToggle /></div>
            {cart.map((item) => (
              <article className="shop-line" key={item.variantId}>
                <Link to={`/view-details/${item.slug}`} className="shop-line__image" tabIndex={-1} aria-hidden="true">
                  <img src={item.image ?? CAR_IMAGE_FALLBACK} alt="" loading="lazy" />
                </Link>
                <div>
                  <h3 className="shop-line__name"><Link to={`/view-details/${item.slug}`}>{item.name}</Link></h3>
                  <div className="shop-line__meta">
                    {item.variantName && <span>{item.color && <span className="shop-line__swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />}{item.variantName}</span>}
                    <span>{formatMoney(item.price[currency], currency)} each</span>
                  </div>
                  <div className="shop-line__actions">
                    <div className="shop-quantity" role="group" aria-label={`Quantity of ${item.name}`}>
                      <button type="button" aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => dispatch(setCartQuantity({ variantId: item.variantId, quantity: item.quantity - 1 }))}><Minus aria-hidden="true" /></button>
                      <output aria-live="polite">{item.quantity}</output>
                      <button type="button" aria-label="Increase quantity" disabled={item.quantity >= MAX_QUANTITY_PER_ITEM} onClick={() => dispatch(setCartQuantity({ variantId: item.variantId, quantity: item.quantity + 1 }))}><Plus aria-hidden="true" /></button>
                    </div>
                    <button type="button" className="shop-link-button" onClick={() => dispatch(removeFromCart(item.variantId))}><Trash2 aria-hidden="true" />Remove</button>
                  </div>
                </div>
                <p className="shop-line__price">{formatMoney(item.price[currency] * item.quantity, currency)}</p>
              </article>
            ))}
          </section>

          <aside className="shop-panel shop-summary" aria-labelledby="cart-summary-title">
            <div className="shop-panel__heading"><h2 id="cart-summary-title">Order summary</h2></div>
            <div className="shop-panel__body">
              <dl className="shop-summary__rows">
                <div><dt>Subtotal ({units} {units === 1 ? "car" : "cars"})</dt><dd>{formatMoney(subtotal, currency)}</dd></div>
                <div><dt>Delivery</dt><dd>Arranged after payment</dd></div>
                <div className="shop-summary__total"><dt>Estimated total</dt><dd>{formatMoney(subtotal, currency)}</dd></div>
              </dl>
              <button type="button" className="shop-button" onClick={checkout}>Proceed to checkout <ArrowRight aria-hidden="true" /></button>
              <p className="shop-summary__note">Final prices and stock are confirmed when you place your order. You can buy up to {MAX_QUANTITY_PER_ITEM} of each car.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
