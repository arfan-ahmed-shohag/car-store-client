import { Link } from "react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { MAX_QUANTITY_PER_ITEM, removeFromCart, setCartQuantity, type CartItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";

/** One car in the cart, used by the cart page and the cart drawer. */
export default function CartLine({ item, onNavigate }: { item: CartItem; onNavigate?: () => void }) {
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const href = `/view-details/${item.slug}`;
  return (
    <article className="shop-line">
      <Link to={href} className="shop-line__image" tabIndex={-1} aria-hidden="true" onClick={onNavigate}>
        <img src={item.image ?? CAR_IMAGE_FALLBACK} alt="" loading="lazy" />
      </Link>
      <div>
        <h3 className="shop-line__name"><Link to={href} onClick={onNavigate}>{item.name}</Link></h3>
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
  );
}
