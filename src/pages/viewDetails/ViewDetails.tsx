import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CarFront, Check, ChevronRight, Fuel, Gauge, LoaderCircle, Minus, Plus, Settings2, ShoppingBag, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import type { ChangeEvent, PointerEvent } from "react";
import { toast } from "sonner";
import ReactStars from "react-rating-stars-component";
import { useGetProductQuery, useGetProductReviewsQuery, useGetSimilarProductsQuery } from "../../redux/fetchers/products/productApi";
import { addToCart, MAX_QUANTITY_PER_ITEM, toShoppingItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { formatMoney, formatPrice, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { displayVariants } from "../home/components/NewArrivalCard";
import type { CheckoutState } from "../checkout/Checkout";
import ReviewForm from "./ReviewForm";
import "./ViewDetails.css";

const displayValue = (value: string | number | null | undefined) => (value === null || value === undefined ? "" : String(value)).trim() || "—";

const ViewDetails = () => {
  const { id = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const token = useAppSelector(currentToken);
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageZoomed, setImageZoomed] = useState(false);
  const { currentData: product, isLoading, isFetching, isError: productError, refetch } = useGetProductQuery(id, { skip: !id });
  const { currentData: reviewPage, isLoading: reviewLoading, isError: reviewError } = useGetProductReviewsQuery({ idOrSlug: product?.id ?? "" }, { skip: !product });
  const { currentData: similarCars = [], isLoading: similarLoading, isError: similarError } = useGetSimilarProductsQuery(product?.id ?? "", { skip: !product });

  useEffect(() => {
    setImageIndex(0);
    setImageZoomed(false);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  if (isLoading || (isFetching && !product)) {
    return <main className="car-details" aria-busy="true"><div className="car-details__loading" role="status"><LoaderCircle className="animate-spin" aria-hidden="true" /><p>Loading car details…</p></div></main>;
  }
  if (productError || !product) {
    return (
      <main className="car-details">
        <div className="car-details__state">
          <CarFront aria-hidden="true" /><h1>This car is unavailable</h1>
          <p>We couldn’t load this car. Please try again or explore our collection.</p>
          <div><button type="button" className="car-details__button" onClick={() => refetch()}>Try again</button><Link className="car-details__text-link" to="/products">Browse cars <ArrowRight aria-hidden="true" /></Link></div>
        </div>
      </main>
    );
  }

  // The colour lives in the URL (?color=slug) so a shared link opens on the same colour.
  const variants = displayVariants(product);
  const requested = variants.find((item) => item.colorSlug === searchParams.get("color"));
  const variant = requested ?? variants.find((item) => item.isDefault && item.inStock) ?? variants.find((item) => item.inStock) ?? variants[0];
  const images = variant.images;
  const activeImage = Math.min(imageIndex, Math.max(0, images.length - 1));
  const hasColors = variants.length > 1;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY_PER_ITEM, variant.stock));
  const canBuy = variant.inStock && Boolean(variant.id);

  const dealActive = Boolean(product.deal && Date.parse(product.deal.endsAt) > Date.now());
  const unitPrice = dealActive && product.deal ? { USD: product.deal.USD, BDT: product.deal.BDT } : product.price;
  const previousPrice = dealActive ? product.price : product.previousPrice;
  const showPrevious = Boolean(previousPrice && previousPrice[currency] > unitPrice[currency]);

  const reviews = reviewPage?.items ?? [];
  const reviewCount = reviewPage?.meta.count ?? product.ratingCount;
  const averageRating = reviewPage?.meta.average ?? product.rating;
  const fullDescription = product.longDescription.trim() || product.description.trim();
  const summaryText = product.description.trim() || fullDescription;
  const shortDescription = summaryText.length > 200 ? `${summaryText.slice(0, 200).replace(/\s+\S*$/, "")}…` : summaryText;
  const descriptionParagraphs = fullDescription.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const mileage = `${product.mileage.toLocaleString("en-US")} km`;
  const specifications = [
    ["Brand", displayValue(product.brand)], ["Model", displayValue(product.model)],
    ["Release Year", displayValue(product.year)], ["Body Type", displayValue(product.bodyType)],
    ["Color", displayValue(variant.colorName)], ["Transmission", displayValue(product.transmission)],
    ["Fuel Type", displayValue(product.fuelType)], ["Engine Size", displayValue(product.engineSize)],
    ["Mileage", mileage], ["Category", displayValue(product.category)],
    ["Condition", displayValue(product.condition)], ["Availability", displayValue(product.availability)],
  ];
  const highlights = [
    { label: "Release year", value: displayValue(product.year), Icon: CalendarDays },
    { label: "Fuel type", value: displayValue(product.fuelType), Icon: Fuel },
    { label: "Transmission", value: displayValue(product.transmission), Icon: Settings2 },
    { label: "Mileage", value: mileage, Icon: Gauge },
  ];

  const selectColor = (colorSlug: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("color", colorSlug);
    setSearchParams(next, { replace: true });
    setImageIndex(0);
    setImageZoomed(false);
    setQuantity(1);
  };
  const changeQuantity = (next: number) => setQuantity(Math.max(1, Math.min(maxQuantity, next)));
  const handleQuantityInput = (event: ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(event.target.value, 10);
    changeQuantity(Number.isNaN(value) ? 1 : value);
  };
  const shoppingItem = toShoppingItem(product, variant, unitPrice);

  const handleAddToCart = () => {
    if (!canBuy) return;
    dispatch(addToCart({ ...shoppingItem, quantity }));
    toast.success("Added to cart", { description: `${product.name}${hasColors ? ` · ${variant.name}` : ""}`, action: { label: "View cart", onClick: () => navigate("/cart") } });
  };

  const handleBuyNow = () => {
    if (!canBuy) return;
    const checkout: CheckoutState = { buyNow: [{ ...shoppingItem, quantity }] };
    if (!token) {
      toast.info("Please sign in to place your order.");
      navigate("/login", { state: { from: "/checkout", checkout } });
      return;
    }
    navigate("/checkout", { state: checkout });
  };

  const handleImagePointer = (event: PointerEvent<HTMLDivElement>) => {
    if (images.length === 0) return;
    if (event.pointerType === "touch" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      if (imageZoomed) setImageZoomed(false);
      return;
    }
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));
    frame.style.setProperty("--gallery-zoom-x", `${x}%`);
    frame.style.setProperty("--gallery-zoom-y", `${y}%`);
    if (!imageZoomed) setImageZoomed(true);
  };

  return (
    <main className="car-details">
      <div className="car-details__container">
        <nav className="car-details__breadcrumb" aria-label="Breadcrumb">
          <ol><li><Link to="/">Home</Link></li><li><ChevronRight aria-hidden="true" /><Link to="/products">Cars</Link></li><li aria-current="page"><ChevronRight aria-hidden="true" /><span>{product.name}</span></li></ol>
        </nav>

        <section className="car-details__overview" aria-labelledby="car-title">
          <div className="car-gallery">
            <div
              className="car-gallery__stage"
              data-zoomed={imageZoomed}
              data-has-image={images.length > 0}
              onPointerEnter={handleImagePointer}
              onPointerMove={handleImagePointer}
              onPointerLeave={() => setImageZoomed(false)}
              onPointerCancel={() => setImageZoomed(false)}
            >
              {images.map((image, index) => (
                <img key={`${variant.id}-${index}`} src={image} alt={index === activeImage ? `${product.name}${hasColors ? ` in ${variant.name}` : ""}, photo ${index + 1}` : ""} aria-hidden={index !== activeImage} data-active={index === activeImage} loading={index === 0 ? "eager" : "lazy"} decoding="async" />
              ))}
              {product.bodyType && <span className="car-gallery__label"><CarFront aria-hidden="true" />{product.bodyType}</span>}
              {images.length > 0 && <span className="car-gallery__count">{activeImage + 1} / {images.length}</span>}
            </div>
            {images.length > 1 && (
              <div className="car-gallery__thumbnails" role="group" aria-label="Car photos">
                {images.map((image, index) => <button key={`${variant.id}-${index}`} type="button" aria-label={`View photo ${index + 1} of ${product.name}`} aria-pressed={index === activeImage} onClick={() => { setImageIndex(index); setImageZoomed(false); }}><img src={image} alt="" loading="lazy" /></button>)}
              </div>
            )}
          </div>

          <div className="car-summary">
            <div className="car-summary__top"><p className="car-details__eyebrow">{product.brand}</p><span className="car-summary__stock" data-in-stock={canBuy}>{canBuy ? (variant.stock <= 3 ? `Only ${variant.stock} left` : "In stock") : "Out of stock"}</span></div>
            <h1 id="car-title">{product.name}</h1>
            <div className="car-summary__rating" aria-label={`Average review: ${averageRating.toFixed(1)} out of 5, ${reviewCount} reviews`}>
              <ReactStars key={`${product.id}-${averageRating}`} count={5} value={averageRating} size={20} isHalf={true} edit={false} activeColor="#f57c1f" />
              <span>{averageRating.toFixed(1)} <span>({reviewCount} reviews)</span></span>
            </div>
            <p className="car-summary__price">
              {formatPrice(unitPrice, currency)}
              {showPrevious && previousPrice && <del className="car-summary__previous-price"><span className="sr-only">Previous price: </span>{formatMoney(previousPrice[currency], currency)}</del>}
              {dealActive && <span className="car-summary__deal">Deal of the day</span>}
            </p>
            <p className="car-summary__description">{shortDescription}</p>
            {fullDescription && fullDescription !== shortDescription && <a className="car-summary__read-more" href="#car-description">Read full description <ArrowDown aria-hidden="true" /></a>}

            {hasColors && (
              <fieldset className="car-colors">
                <legend>Color: <strong>{variant.colorName}</strong></legend>
                <div className="car-colors__options">
                  {variants.map((item) => (
                    <label key={item.id} className="car-colors__option" data-selected={item.id === variant.id} data-sold-out={!item.inStock} title={`${item.colorName}${item.inStock ? "" : " (sold out)"}`}>
                      <input type="radio" className="sr-only" name="car-color" value={item.colorSlug} checked={item.id === variant.id} onChange={() => selectColor(item.colorSlug)} />
                      <span className="car-colors__swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
                      <span className="sr-only">{item.colorName}{item.inStock ? "" : ", sold out"}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <dl className="car-summary__highlights">
              {highlights.map(({ label, value, Icon }) => <div key={label}><Icon aria-hidden="true" /><div><dt>{label}</dt><dd>{value}</dd></div></div>)}
            </dl>
            {product.tags.length > 0 && <div className="car-summary__tags"><span>Tags</span>{product.tags.map((tag, index) => <span key={`${tag}-${index}`}>#{tag}</span>)}</div>}
            <div className="car-summary__purchase">
              <div className="car-quantity"><label htmlFor="car-quantity">Quantity</label><div><button type="button" onClick={() => changeQuantity(quantity - 1)} disabled={!canBuy || quantity <= 1} aria-label="Decrease quantity"><Minus aria-hidden="true" /></button><input id="car-quantity" type="number" min={1} max={maxQuantity} value={quantity} onChange={handleQuantityInput} disabled={!canBuy} /><button type="button" onClick={() => changeQuantity(quantity + 1)} disabled={!canBuy || quantity >= maxQuantity} aria-label="Increase quantity"><Plus aria-hidden="true" /></button></div></div>
              <button type="button" className="car-summary__add-cart" onClick={handleAddToCart} disabled={!canBuy}><ShoppingCart aria-hidden="true" />{canBuy ? "Add to cart" : "Sold out"}</button>
              <button type="button" className="car-details__button car-summary__buy" onClick={handleBuyNow} disabled={!canBuy}><ShoppingBag aria-hidden="true" />Buy Now</button>
            </div>
            <Link className="car-summary__contact" to="/contact" state={{ from: location.pathname }}>Questions about this car? Contact our team <ArrowUpRight aria-hidden="true" /></Link>
          </div>
        </section>

        <div className="car-details__lower">
          <div className="car-details__information">
            {descriptionParagraphs.length > 0 && (
              <section id="car-description" className="car-description" aria-labelledby="car-description-title">
                <div className="car-details__heading">
                  <p className="car-details__eyebrow">A closer look</p>
                  <h2 id="car-description-title">Details</h2>
                </div>
                <div className="car-description__content">
                  {descriptionParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                </div>
              </section>
            )}
            <section className="car-specifications" aria-labelledby="car-specifications-title">
              <div className="car-details__heading"><p className="car-details__eyebrow">Get to know this car</p><h2 id="car-specifications-title">Specifications</h2></div>
              <dl className="car-specifications__table">
                {specifications.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                <div><dt>Features</dt><dd>{product.features.length > 0 ? <ul>{product.features.map((feature, index) => <li key={`${feature}-${index}`}><Check aria-hidden="true" />{feature}</li>)}</ul> : "—"}</dd></div>
                <div><dt>Warranty Details</dt><dd>{displayValue(product.warranty)}</dd></div>
              </dl>
            </section>

            <section className="car-reviews" aria-labelledby="car-reviews-title">
              <div className="car-details__heading"><p className="car-details__eyebrow">From the driver’s seat</p><h2 id="car-reviews-title">Customer reviews <span>({reviewCount})</span></h2></div>
              {reviewLoading ? <p className="car-details__empty" role="status">Loading reviews…</p> : reviewError ? <p className="car-details__empty">Reviews are unavailable right now. Please try again later.</p> : reviews.length === 0 ? <p className="car-details__empty">No reviews yet. Be the first to share your thoughts about this car.</p> : (
                <div className="car-reviews__list">{reviews.map((item) => <article className="car-review" key={item.id}><ReactStars count={5} value={item.rating} size={20} edit={false} activeColor="#f57c1f" /><p>{item.comment}</p><div className="car-review__author"><span>{item.author.name}{item.isVerifiedPurchase && <span className="car-review__verified"><Check aria-hidden="true" />Verified buyer</span>}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long" })}</time></div></article>)}</div>
              )}
              <ReviewForm key={product.id} productId={product.id} />
            </section>
          </div>

          <aside className="car-similar" aria-labelledby="similar-cars-title">
            <div className="car-details__heading"><p className="car-details__eyebrow">Keep exploring</p><h2 id="similar-cars-title">You may also like</h2></div>
            {similarLoading ? <p className="car-details__empty" role="status">Finding more cars…</p> : similarError ? <p className="car-details__empty">More cars are unavailable right now.</p> : similarCars.length === 0 ? <p className="car-details__empty">No recommendations available yet.</p> : (
              <div className="car-similar__list">{similarCars.map((car) => <Link key={car.id} to={`/view-details/${car.slug}`} className="car-similar__card"><div className="car-similar__image">{car.image ? <img src={car.image} alt="" loading="lazy" /> : <CarFront aria-hidden="true" />}</div><div><h3>{car.name}</h3><p>{formatPrice(car.price, currency)}</p></div><ArrowRight aria-hidden="true" /></Link>)}</div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
};

export default ViewDetails;
