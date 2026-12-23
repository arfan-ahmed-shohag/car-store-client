import { useEffect, type MouseEvent } from "react";
import { Link } from "react-router";
import { ArrowLeftRight, ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { addToCart } from "../../redux/fetchers/shopping/shoppingSlice";
import { flyToCart, photoNear } from "../../lib/flyToCart";
import { useCompare } from "../../redux/fetchers/shopping/useCompare";
import { formatPrice, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { useWishlist, type WishlistEntry } from "../../redux/fetchers/wishlist/useWishlist";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";
import { Sk } from "../../components/skeleton/Sk";
import CurrencyToggle from "../checkout/CurrencyToggle";
import "../checkout/Checkout.css";
import "./Wishlist.css";

export default function Wishlist() {
  const { items, isLoading, signedIn, removeItem } = useWishlist();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Wishlist | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        <div className="wishlist-heading">
          <div>
            <p className="shop-page__eyebrow">Saved for later</p>
            <h1>Your wishlist</h1>
            <p className="shop-page__intro">
              {isLoading ? "Loading your saved cars…" : items.length ? `${items.length} ${items.length === 1 ? "car" : "cars"} saved. Compare them side by side, or add one to your cart.` : "Tap the heart on any car to keep it here."}
            </p>
          </div>
          <CurrencyToggle label="Prices in" />
        </div>

        {!signedIn && items.length > 0 && (
          <p className="wishlist-note"><Heart aria-hidden="true" /><span>These cars are saved in this browser only. <Link to="/login" state={{ from: "/wishlist" }}>Sign in</Link> to keep them on every device.</span></p>
        )}

        {isLoading ? (
          <div className="wishlist-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="wishlist-card"><Sk className="sk-fill" style={{ aspectRatio: "4 / 3" }} /><div className="wishlist-card__body"><Sk w="40%" /><Sk w="80%" h={18} /><Sk w="50%" /></div></div>)}
          </div>
        ) : items.length === 0 ? (
          <div className="shop-empty">
            <Heart aria-hidden="true" />
            <h2>No saved cars yet</h2>
            <p>Save the cars you like while you browse, and come back to them any time.</p>
            <Link className="shop-button" to="/products">Explore cars <ArrowRight aria-hidden="true" /></Link>
          </div>
        ) : (
          <ul className="wishlist-grid">
            {items.map((item) => <WishlistCard key={item.productId} item={item} onRemove={() => removeItem(item)} />)}
          </ul>
        )}
      </div>
    </main>
  );
}

function WishlistCard({ item, onRemove }: { item: WishlistEntry; onRemove: () => void }) {
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const compare = useCompare();
  const comparing = compare.has(item.productId);
  const soldOut = item.inStock === false;
  const canBuy = !soldOut && Boolean(item.variantId);
  const href = `/view-details/${item.slug}`;
  const discounted = Boolean(item.previousPrice && item.previousPrice[currency] > item.price[currency]);

  const addLine = (event: MouseEvent<HTMLButtonElement>) => {
    flyToCart(photoNear(event.currentTarget, ".wishlist-card"), event.currentTarget);
    dispatch(addToCart(item));
  };

  return (
    <li className="wishlist-card">
      <Link to={href} className="wishlist-card__image" tabIndex={-1} aria-hidden="true">
        <img src={item.image ?? CAR_IMAGE_FALLBACK} alt="" loading="lazy" />
        {soldOut && <span className="wishlist-card__badge">Sold out</span>}
      </Link>
      <div className="wishlist-card__body">
        {(item.brand || item.year) && <p className="wishlist-card__meta">{[item.brand, item.year].filter(Boolean).join(" · ")}</p>}
        <h2 className="wishlist-card__name"><Link to={href}>{item.name}</Link></h2>
        <p className="wishlist-card__price">
          {formatPrice(item.price, currency)}
          {discounted && item.previousPrice && <del>{formatPrice(item.previousPrice, currency)}</del>}
        </p>
        <div className="wishlist-card__actions">
          <button type="button" className="shop-button" onClick={addLine} disabled={!canBuy}><ShoppingBag aria-hidden="true" />{soldOut ? "Sold out" : "Add to cart"}</button>
          <div className="wishlist-card__links">
            <button type="button" className="shop-link-button" aria-pressed={comparing} data-active={comparing} onClick={() => compare.toggle({ productId: item.productId, slug: item.slug, name: item.name, image: item.image })}>
              <ArrowLeftRight aria-hidden="true" />{comparing ? "In compare" : "Compare"}
            </button>
            <button type="button" className="shop-link-button" onClick={onRemove}><Trash2 aria-hidden="true" />Remove</button>
          </div>
        </div>
      </div>
    </li>
  );
}
