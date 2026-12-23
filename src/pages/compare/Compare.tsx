import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeftRight, ArrowRight, Check, Heart, Link2, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { useCompareProductsQuery } from "../../redux/fetchers/products/productApi";
import { addToCart, clearCompare, MAX_COMPARE, removeFromCompare, toShoppingItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { flyToCart, photoNear } from "../../lib/flyToCart";
import { useCompare } from "../../redux/fetchers/shopping/useCompare";
import { useWishlist } from "../../redux/fetchers/wishlist/useWishlist";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";
import { Sk } from "../../components/skeleton/Sk";
import type { Currency, ProductDetail } from "../../types/api";
import CurrencyToggle from "../checkout/CurrencyToggle";
import "../checkout/Checkout.css";
import "./Compare.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SpecRow {
  label: string;
  show: (car: ProductDetail) => ReactNode;
  /** Comparable value: rows where every car has the same one are hidden by "Only differences". */
  value: (car: ProductDetail) => string | number | null;
  /** Which end of the scale is better; that car's cell is highlighted. */
  best?: "min" | "max";
}

const priceOf = (car: ProductDetail, currency: Currency) => car.deal?.[currency] ?? car.price[currency];
const text = (value: string | null | undefined) => value || "—";

function specRows(currency: Currency): SpecRow[] {
  return [
    {
      label: "Price",
      value: (car) => priceOf(car, currency),
      best: "min",
      show: (car) => (
        <span className="compare-price">
          {formatMoney(priceOf(car, currency), currency)}
          {car.deal ? <small>Deal price</small> : car.previousPrice && car.previousPrice[currency] > car.price[currency] ? <del>{formatMoney(car.previousPrice[currency], currency)}</del> : null}
        </span>
      ),
    },
    { label: "Brand", value: (car) => car.brand, show: (car) => car.brand },
    { label: "Model", value: (car) => car.model, show: (car) => car.model },
    { label: "Year", value: (car) => car.year, best: "max", show: (car) => car.year },
    { label: "Mileage", value: (car) => car.mileage, best: "min", show: (car) => `${car.mileage.toLocaleString("en-US")} km` },
    { label: "Condition", value: (car) => car.condition, show: (car) => text(car.condition) },
    { label: "Body type", value: (car) => car.bodyType, show: (car) => text(car.bodyType) },
    { label: "Fuel", value: (car) => car.fuelType, show: (car) => text(car.fuelType) },
    { label: "Transmission", value: (car) => car.transmission, show: (car) => text(car.transmission) },
    { label: "Engine", value: (car) => car.engineSize, show: (car) => text(car.engineSize) },
    { label: "Category", value: (car) => car.category, show: (car) => car.category },
    { label: "Colours", value: (car) => car.variants.map((variant) => variant.colorName).join(", "), show: (car) => (
      <span className="compare-colors">{car.variants.map((variant) => <span key={variant.id} title={variant.colorName}><i style={{ backgroundColor: variant.color }} />{variant.colorName}</span>)}</span>
    ) },
    { label: "Rating", value: (car) => (car.ratingCount ? car.rating : null), best: "max", show: (car) => (car.ratingCount ? `${car.rating.toFixed(1)} / 5 (${car.ratingCount} ${car.ratingCount === 1 ? "review" : "reviews"})` : "No reviews yet") },
    { label: "Warranty", value: (car) => car.warranty, show: (car) => text(car.warranty) },
    { label: "Availability", value: (car) => car.availability, show: (car) => text(car.availability) },
    { label: "Stock", value: (car) => (car.inStock ? "in" : "out"), show: (car) => (car.inStock ? (car.totalStock <= 3 ? `Only ${car.totalStock} left` : "In stock") : "Sold out") },
  ];
}

/** The best value of a row, or null when it doesn't single anyone out (all equal or missing). */
function bestValue(row: SpecRow, cars: ProductDetail[]) {
  if (!row.best) return null;
  const values = cars.map(row.value).filter((value): value is number => typeof value === "number");
  if (values.length < 2 || new Set(values).size === 1) return null;
  return row.best === "min" ? Math.min(...values) : Math.max(...values);
}

export default function Compare() {
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const [params, setParams] = useSearchParams();
  const compare = useCompare();
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  // A shared link names the cars; otherwise the compare list in this browser is used.
  const fromUrl = (params.get("ids") ?? "").split(",").filter((id) => UUID.test(id)).slice(0, MAX_COMPARE);
  const ids = fromUrl.length ? fromUrl : compare.items.map((item) => item.productId);
  const { currentData: cars = [], isFetching, isError, refetch } = useCompareProductsQuery(ids, { skip: ids.length < 2 });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Compare cars | AutoSphere";
    return () => { document.title = previousTitle; };
  }, []);

  const rows = useMemo(() => specRows(currency), [currency]);
  const features = useMemo(() => [...new Set(cars.flatMap((car) => car.features))].sort((a, b) => a.localeCompare(b)), [cars]);
  const differs = (values: unknown[]) => new Set(values.map((value) => JSON.stringify(value))).size > 1;
  const visibleRows = onlyDifferences ? rows.filter((row) => differs(cars.map(row.value))) : rows;
  const visibleFeatures = onlyDifferences ? features.filter((feature) => differs(cars.map((car) => car.features.includes(feature)))) : features;
  const openSlots = Math.max(0, Math.min(MAX_COMPARE, Math.max(2, cars.length + 1)) - cars.length);

  const remove = (id: string) => {
    dispatch(removeFromCompare(id));
    if (fromUrl.length) {
      const rest = fromUrl.filter((item) => item !== id);
      setParams(rest.length ? { ids: rest.join(",") } : {}, { replace: true });
    }
  };

  const clearAll = () => {
    dispatch(clearCompare());
    setParams({}, { replace: true });
  };

  const copyLink = async () => {
    const url = `${window.location.origin}/compare?ids=${cars.map((car) => car.id).join(",")}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied. Anyone with it can see this comparison.");
    } catch {
      toast.error("We couldn't copy the link.", { description: url });
    }
  };

  const heading = (
    <div className="compare-heading">
      <div>
        <p className="shop-page__eyebrow">Side by side</p>
        <h1>Compare cars</h1>
        <p className="shop-page__intro">Compare up to {MAX_COMPARE} cars. The best price, year, mileage and rating are highlighted.</p>
      </div>
      <CurrencyToggle label="Prices in" />
    </div>
  );

  if (ids.length < 2) {
    return (
      <main className="shop-page">
        <div className="shop-page__container">
          {heading}
          <div className="shop-empty">
            <ArrowLeftRight aria-hidden="true" />
            <h2>{ids.length === 1 ? "Add one more car" : "Pick cars to compare"}</h2>
            <p>Use the <ArrowLeftRight aria-label="compare" className="compare-inline-icon" /> button on any car, or “Compare” in your wishlist. You need at least 2 cars.</p>
            <div className="compare-empty-actions">
              <Link className="shop-button" to="/products">Browse cars <ArrowRight aria-hidden="true" /></Link>
              <Link className="shop-button shop-button--secondary" to="/wishlist"><Heart aria-hidden="true" />Your wishlist</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="shop-page">
      <div className="shop-page__container">
        {heading}
        <div className="compare-toolbar">
          <label className="shop-check"><input type="checkbox" checked={onlyDifferences} onChange={(event) => setOnlyDifferences(event.target.checked)} /><span>Show only differences</span></label>
          <div className="compare-toolbar__actions">
            <button type="button" className="shop-link-button" onClick={copyLink} disabled={cars.length < 2}><Link2 aria-hidden="true" />Copy link</button>
            <button type="button" className="shop-link-button" onClick={clearAll}><X aria-hidden="true" />Clear all</button>
          </div>
        </div>

        {isError ? (
          <div className="shop-empty"><h2>We couldn't load these cars</h2><p>Please try again.</p><button type="button" className="shop-button" onClick={() => refetch()}>Try again</button></div>
        ) : isFetching && cars.length === 0 ? (
          <CompareSkeleton columns={ids.length} />
        ) : (
          <div className="compare-scroll" aria-busy={isFetching}>
            <table className="compare-table" style={{ ["--compare-columns" as string]: cars.length + openSlots }}>
              <caption className="sr-only">Comparison of {cars.map((car) => car.name).join(", ")}</caption>
              <thead>
                <tr>
                  <td className="compare-table__corner" />
                  {cars.map((car) => <th key={car.id} scope="col"><CarHeader car={car} currency={currency} onRemove={() => remove(car.id)} /></th>)}
                  {Array.from({ length: openSlots }, (_, index) => (
                    <td key={`slot-${index}`} className="compare-slot">
                      <Link to="/products"><Plus aria-hidden="true" /><span>Add a car</span></Link>
                    </td>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const best = bestValue(row, cars);
                  return (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {cars.map((car) => {
                        const isBest = best !== null && row.value(car) === best;
                        return <td key={car.id} data-best={isBest || undefined}>{row.show(car)}{isBest && <span className="compare-best">Best</span>}</td>;
                      })}
                      {Array.from({ length: openSlots }, (_, index) => <td key={`slot-${index}`} />)}
                    </tr>
                  );
                })}
                {visibleFeatures.length > 0 && (
                  <tr className="compare-table__section"><th scope="rowgroup" colSpan={cars.length + openSlots + 1}>Features</th></tr>
                )}
                {visibleFeatures.map((feature) => (
                  <tr key={feature}>
                    <th scope="row">{feature}</th>
                    {cars.map((car) => (
                      <td key={car.id} className="compare-feature">
                        {car.features.includes(feature) ? <Check aria-label="Included" /> : <Minus aria-label="Not included" />}
                      </td>
                    ))}
                    {Array.from({ length: openSlots }, (_, index) => <td key={`slot-${index}`} />)}
                  </tr>
                ))}
                {onlyDifferences && visibleRows.length === 0 && visibleFeatures.length === 0 && (
                  <tr><td colSpan={cars.length + openSlots + 1} className="compare-same">These cars have the same specifications.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!isFetching && cars.length < ids.length && cars.length > 0 && (
          <p className="shop-summary__note">{ids.length - cars.length === 1 ? "One car is" : "Some cars are"} no longer for sale and {ids.length - cars.length === 1 ? "was" : "were"} left out.</p>
        )}
      </div>
    </main>
  );
}

function CarHeader({ car, currency, onRemove }: { car: ProductDetail; currency: Currency; onRemove: () => void }) {
  const dispatch = useAppDispatch();
  const wishlist = useWishlist();
  const variant = car.variants.find((item) => item.isDefault) ?? car.variants[0];
  const item = toShoppingItem(car, variant, car.deal ? { USD: car.deal.USD, BDT: car.deal.BDT } : undefined);
  const canBuy = Boolean(variant?.inStock && variant.id);
  const saved = wishlist.savedIds.has(car.id);

  return (
    <div className="compare-car">
      <button type="button" className="compare-car__remove" aria-label={`Remove ${car.name} from compare`} title="Remove" onClick={onRemove}><X aria-hidden="true" /></button>
      <Link to={`/view-details/${car.slug}`} className="compare-car__image"><img src={car.image ?? CAR_IMAGE_FALLBACK} alt="" loading="lazy" /></Link>
      <p className="compare-car__brand">{car.brand} · {car.year}</p>
      <Link to={`/view-details/${car.slug}`} className="compare-car__name">{car.name}</Link>
      <p className="compare-car__price">{formatMoney(priceOf(car, currency), currency)}</p>
      <div className="compare-car__actions">
        <button type="button" className="shop-button" disabled={!canBuy} onClick={(event) => { flyToCart(photoNear(event.currentTarget, ".compare-car"), event.currentTarget); dispatch(addToCart(item)); }}>
          <ShoppingBag aria-hidden="true" />{canBuy ? "Add to cart" : "Sold out"}
        </button>
        <button type="button" className="compare-car__save" aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${car.name} ${saved ? "from" : "to"} wishlist`} title={saved ? "Saved" : "Save"} data-saved={saved} onClick={() => wishlist.toggle(car, item)}>
          <Heart fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function CompareSkeleton({ columns }: { columns: number }) {
  return (
    <div className="compare-scroll" aria-hidden="true">
      <div className="compare-skeleton" style={{ gridTemplateColumns: `160px repeat(${columns}, minmax(200px, 1fr))` }}>
        <span />
        {Array.from({ length: columns }, (_, index) => <div key={index} className="compare-car"><Sk className="sk-fill" style={{ aspectRatio: "4 / 3" }} /><Sk w="50%" /><Sk w="80%" h={18} /><Sk w="40%" /><Sk className="sk-fill" style={{ height: 42 }} /></div>)}
        {Array.from({ length: 8 }, (_, row) => [<Sk key={`l${row}`} w="70%" />, ...Array.from({ length: columns }, (_, index) => <Sk key={`${row}-${index}`} w="60%" />)])}
      </div>
    </div>
  );
}
