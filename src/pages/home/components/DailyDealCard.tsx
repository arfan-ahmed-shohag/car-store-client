import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router";
import { Star } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../redux/hooks";
import { addToCart, toShoppingItem } from "../../../redux/fetchers/shopping/shoppingSlice";
import { flyToCart, photoNear } from "../../../lib/flyToCart";
import { formatMoney, selectCurrency } from "../../../redux/fetchers/currency/currencySlice";
import type { HomeContent } from "../../../types/api";
import { displayVariants } from "../../../utils/productDisplay";

export type DailyDeal = NonNullable<HomeContent["deal"]>;

export default function DailyDealCard({ deal }: { deal: DailyDeal }) {
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const product = deal.product;
  const variants = displayVariants(product);
  const variant = variants.find((item) => item.inStock) ?? variants[0];
  const price = deal.price[currency];
  const previousPrice = product.price[currency];
  const [now, setNow] = useState(() => Date.now());
  const deadline = Date.parse(deal.endsAt);
  const secondsLeft = Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
  const expired = secondsLeft === 0;
  const soldOut = !variant.inStock || !variant.id;
  const saving = Math.max(0, previousPrice - price);
  const discount = previousPrice > 0 ? Math.round((saving / previousPrice) * 100) : 0;
  const rating = Math.max(0, Math.min(5, product.rating));
  const countdown = [
    { label: "days", value: Math.floor(secondsLeft / 86400) },
    { label: "hours", value: Math.floor((secondsLeft % 86400) / 3600) },
    { label: "mins", value: Math.floor((secondsLeft % 3600) / 60) },
    { label: "secs", value: secondsLeft % 60 },
  ];

  useEffect(() => {
    if (expired) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expired, deal.endsAt]);

  const handleAddToCart = (event: MouseEvent<HTMLButtonElement>) => {
    if (expired || soldOut) return;
    flyToCart(photoNear(event.currentTarget, ".deal-of-day"), event.currentTarget);
    // The cart shows the deal price; the server applies the live deal again when the order is placed.
    dispatch(addToCart(toShoppingItem(product, variant, deal.price)));
  };

  return (
    <article className="deal-of-day" aria-labelledby="daily-deal-title">
      <div className="deal-of-day__visual">
        <img src={variant.images[0]} alt={product.name} loading="lazy" decoding="async" />
        {saving > 0 && (
          <div className="deal-of-day__saving">
            <span>Save</span>
            <strong>{formatMoney(saving, currency)}</strong>
          </div>
        )}
      </div>
      <div className="deal-of-day__details">
        <p className="deal-of-day__eyebrow">Deal of the day</p>
        <h3 id="daily-deal-title"><Link to={`/view-details/${product.slug}`}>{product.name}</Link></h3>
        <div className="deal-of-day__rating" role="img" aria-label={`Rated ${rating} out of 5`}>
          {Array.from({ length: 5 }, (_, index) => <Star key={index} fill={index < Math.round(rating) ? "currentColor" : "none"} aria-hidden="true" />)}
        </div>
        <p className="deal-of-day__price">
          <span><span className="sr-only">Price: </span>{formatMoney(price, currency)}</span>
          {saving > 0 && <><del><span className="sr-only">Previous price: </span>{formatMoney(previousPrice, currency)}</del><span className="deal-of-day__discount">{discount}% off</span></>}
        </p>
        <div className="deal-of-day__countdown" role="timer" aria-label={expired ? "Offer ended" : "Time remaining for this offer"} aria-live="off">
          {countdown.map((part) => (
            <div key={part.label}>
              <span className="deal-of-day__number">{String(part.value).padStart(2, "0")}</span>
              <span className="deal-of-day__unit">{part.label}</span>
            </div>
          ))}
        </div>
        <button type="button" className="deal-of-day__cart" onClick={handleAddToCart} disabled={expired || soldOut}>
          {expired ? "Offer ended" : soldOut ? "Sold out" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
