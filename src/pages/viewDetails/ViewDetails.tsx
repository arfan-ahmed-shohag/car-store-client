import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeftRight, ArrowRight, BadgeCheck, CalendarDays, CarFront, Check, ChevronRight, CircleDollarSign, Clock, Cog, Fuel, Gauge, Heart,
  MessageCircle, Minus, Palette, Plus, Settings2, Share2, ShieldCheck, ShoppingBag, ShoppingCart, Sparkles, Star, Truck, Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { toast } from "sonner";
import ReactStars from "react-rating-stars-component";
import { useGetProductQuery, useGetProductReviewsQuery, useGetSimilarProductsQuery } from "../../redux/fetchers/products/productApi";
import { addToCart, MAX_QUANTITY_PER_ITEM, toShoppingItem } from "../../redux/fetchers/shopping/shoppingSlice";
import { flyToCart } from "../../lib/flyToCart";
import { useCompare } from "../../redux/fetchers/shopping/useCompare";
import { useWishlist } from "../../redux/fetchers/wishlist/useWishlist";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { displayVariants } from "../../utils/productDisplay";
import type { CheckoutState } from "../checkout/Checkout";
import CurrencyToggle from "../checkout/CurrencyToggle";
import NewArrivalCard from "../home/components/NewArrivalCard";
import ReviewForm from "./ReviewForm";
import DetailsGallery from "./DetailsGallery";
import FinanceCalculator from "./FinanceCalculator";
import { DEFAULT_APR, DEFAULT_DOWN_PERCENT, monthlyPayment, timeLeft } from "./finance";
import { CarDetailsSkeleton, ReviewsSkeleton, SimilarCarsSkeleton } from "./DetailsSkeletons";
import { setPageMeta } from "../../lib/pageMeta";
import "../home/components/CarCollection.css";
import "./ViewDetails.css";

const show = (value: string | number | null | undefined) => (value === null || value === undefined ? "" : String(value)).trim() || "—";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "specifications", label: "Specifications" },
  { id: "features", label: "Features" },
  { id: "finance", label: "Payment estimate" },
  { id: "reviews", label: "Reviews" },
] as const;

const ViewDetails = () => {
  const { id = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const currency = useAppSelector(selectCurrency);
  const token = useAppSelector(currentToken);
  const wishlist = useWishlist();
  const compare = useCompare();
  const [quantity, setQuantity] = useState(1);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const { currentData: product, isLoading, isFetching, isError: productError, refetch } = useGetProductQuery(id, { skip: !id });
  const { currentData: reviewPage, isLoading: reviewLoading, isError: reviewError } = useGetProductReviewsQuery({ idOrSlug: product?.id ?? "" }, { skip: !product });
  const { currentData: similarCars = [], isLoading: similarLoading, isError: similarError } = useGetSimilarProductsQuery(product?.id ?? "", { skip: !product });

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    if (!product) return;
    return setPageMeta({
      title: `${product.year} ${product.name} | AutoSphere`,
      description: product.description || `${product.year} ${product.name}: ${product.condition}, ${product.transmission}, ${product.fuelType}. See full specs, photos and price at AutoSphere.`,
      image: product.image ?? undefined,
    });
  }, [product]);

  // Highlights the section tab for the part of the page being read.
  useEffect(() => {
    if (!product) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: "-140px 0px -55% 0px" });
    SECTIONS.forEach((section) => { const element = document.getElementById(section.id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, [product]);

  if (isLoading || (isFetching && !product)) return <CarDetailsSkeleton />;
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
  const hasColors = variants.length > 1;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY_PER_ITEM, variant.stock));
  const canBuy = variant.inStock && Boolean(variant.id);

  const dealActive = Boolean(product.deal && Date.parse(product.deal.endsAt) > Date.now());
  const unitPrice = dealActive && product.deal ? { USD: product.deal.USD, BDT: product.deal.BDT } : product.price;
  const previousPrice = dealActive ? product.price : product.previousPrice;
  const saving = previousPrice && previousPrice[currency] > unitPrice[currency] ? previousPrice[currency] - unitPrice[currency] : 0;
  const estimate = monthlyPayment(unitPrice[currency] * (1 - DEFAULT_DOWN_PERCENT / 100), DEFAULT_APR, 60);

  const reviews = reviewPage?.items ?? [];
  const reviewCount = reviewPage?.meta.count ?? product.ratingCount;
  const averageRating = reviewPage?.meta.average ?? product.rating;
  // A star breakdown is only honest when every review is on this page.
  const breakdown = reviews.length > 0 && reviews.length === reviewCount ? [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((item) => Math.round(item.rating) === stars).length })) : null;

  const fullDescription = product.longDescription.trim() || product.description.trim();
  const paragraphs = fullDescription.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const mileage = `${product.mileage.toLocaleString("en-US")} km`;
  const saved = wishlist.savedIds.has(product.id);
  const comparing = compare.has(product.id);
  const shoppingItem = toShoppingItem(product, variant, unitPrice);

  const keySpecs = [
    { label: "Year", value: show(product.year), Icon: CalendarDays },
    { label: "Mileage", value: mileage, Icon: Gauge },
    { label: "Fuel", value: show(product.fuelType), Icon: Fuel },
    { label: "Transmission", value: show(product.transmission), Icon: Settings2 },
    { label: "Engine", value: show(product.engineSize), Icon: Cog },
    { label: "Body type", value: show(product.bodyType), Icon: CarFront },
    { label: "Condition", value: show(product.condition), Icon: Sparkles },
    { label: "Colour", value: show(variant.colorName), Icon: Palette },
  ];

  const specGroups = [
    { title: "Vehicle", rows: [["Make", product.brand], ["Model", product.model], ["Year", product.year], ["Body type", product.bodyType], ["Category", product.category], ["Condition", product.condition]] },
    { title: "Engine & drivetrain", rows: [["Engine", product.engineSize], ["Fuel type", product.fuelType], ["Transmission", product.transmission], ["Mileage", mileage]] },
    { title: "Colour & stock", rows: [["Selected colour", variant.colorName], ["Colours available", variants.map((item) => item.colorName).join(", ")], ["Availability", product.availability], ["In stock", variant.inStock ? `${variant.stock} ${variant.stock === 1 ? "unit" : "units"}` : "Sold out"]] },
    { title: "Warranty & reference", rows: [["Warranty", product.warranty], ["Stock number", product.sku], ["Listed", new Date(product.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })]] },
  ] as const;

  const selectColor = (colorSlug: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("color", colorSlug);
    setSearchParams(next, { replace: true });
    setQuantity(1);
  };
  const changeQuantity = (next: number) => setQuantity(Math.max(1, Math.min(maxQuantity, next)));
  const handleQuantityInput = (event: ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(event.target.value, 10);
    changeQuantity(Number.isNaN(value) ? 1 : value);
  };

  const handleAddToCart = (event: MouseEvent<HTMLButtonElement>) => {
    if (!canBuy) return;
    flyToCart(document.querySelector<HTMLImageElement>('.cd-gallery__stage img[data-active="true"]'), event.currentTarget);
    dispatch(addToCart({ ...shoppingItem, quantity }));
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

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${product.year} ${product.name}`, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("We couldn't share this page.", { description: url });
    }
  };

  const toggleCompare = () => compare.toggle({ productId: product.id, slug: product.slug, name: product.name, image: product.image });

  return (
    <main className="car-details">
      <div className="car-details__container">
        <nav className="car-details__breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li><Link to="/">Home</Link></li>
            <li><ChevronRight aria-hidden="true" /><Link to="/products">Cars</Link></li>
            <li><ChevronRight aria-hidden="true" /><Link to={`/products?brand=${encodeURIComponent(product.brandSlug)}`}>{product.brand}</Link></li>
            <li aria-current="page"><ChevronRight aria-hidden="true" /><span>{product.name}</span></li>
          </ol>
        </nav>

        <header className="cd-head">
          <div>
            <p className="car-details__eyebrow">{[product.condition, product.brand, product.category].filter(Boolean).join(" · ")}</p>
            <h1 id="car-title">{product.year} {product.name}</h1>
            <ul className="cd-head__facts">
              <li>{mileage}</li>
              {product.transmission && <li>{product.transmission}</li>}
              {product.fuelType && <li>{product.fuelType}</li>}
              {product.bodyType && <li>{product.bodyType}</li>}
              <li><a href="#reviews" className="cd-head__rating" aria-label={`Rated ${averageRating.toFixed(1)} out of 5 from ${reviewCount} reviews`}><Star aria-hidden="true" />{reviewCount ? `${averageRating.toFixed(1)} (${reviewCount})` : "No reviews yet"}</a></li>
            </ul>
          </div>
          <div className="cd-head__actions">
            <button type="button" className="cd-action" data-active={saved} aria-pressed={saved} onClick={() => wishlist.toggle(product, shoppingItem)}><Heart fill={saved ? "currentColor" : "none"} aria-hidden="true" />{saved ? "Saved" : "Save"}</button>
            <button type="button" className="cd-action" data-active={comparing} aria-pressed={comparing} onClick={toggleCompare}><ArrowLeftRight aria-hidden="true" />{comparing ? "In compare" : "Compare"}</button>
            <button type="button" className="cd-action" onClick={share}><Share2 aria-hidden="true" />Share</button>
          </div>
        </header>

        <div className="cd-layout">
          <div className="cd-content">
            <DetailsGallery images={variant.images} name={`${product.year} ${product.name}${hasColors ? ` in ${variant.colorName}` : ""}`} label={product.bodyType} resetKey={variant.id} />

            <dl className="cd-keyspecs" aria-label="Key specifications">
              {keySpecs.map(({ label, value, Icon }) => <div key={label}><Icon aria-hidden="true" /><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>

            <nav className="cd-tabs" aria-label="Sections">
              {SECTIONS.map((section) => <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? "true" : undefined}>{section.label}{section.id === "reviews" && reviewCount > 0 ? ` (${reviewCount})` : ""}</a>)}
            </nav>

            <section id="overview" className="cd-section" aria-labelledby="overview-title">
              <h2 id="overview-title">Overview</h2>
              {paragraphs.length > 0 ? <div className="cd-prose">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="car-details__empty">The seller hasn't added a description yet. Ask our team anything about this car.</p>}
              {product.tags.length > 0 && <ul className="cd-tags" aria-label="Tags">{product.tags.map((tag, index) => <li key={`${tag}-${index}`}>{tag}</li>)}</ul>}
            </section>

            <section id="specifications" className="cd-section" aria-labelledby="specifications-title">
              <h2 id="specifications-title">Specifications</h2>
              <div className="cd-specs">
                {specGroups.map((group) => (
                  <div key={group.title} className="cd-specs__group">
                    <h3>{group.title}</h3>
                    <dl>{group.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{show(value)}</dd></div>)}</dl>
                  </div>
                ))}
              </div>
            </section>

            <section id="features" className="cd-section" aria-labelledby="features-title">
              <h2 id="features-title">Features <span>{product.features.length > 0 ? `(${product.features.length})` : ""}</span></h2>
              {product.features.length > 0
                ? <ul className="cd-features">{product.features.map((feature, index) => <li key={`${feature}-${index}`}><Check aria-hidden="true" />{feature}</li>)}</ul>
                : <p className="car-details__empty">No features listed yet.</p>}
            </section>

            <section id="finance" className="cd-section" aria-labelledby="finance-title">
              <div className="cd-section__heading"><h2 id="finance-title">Payment estimate</h2><CurrencyToggle label="Currency" /></div>
              <FinanceCalculator key={`${product.id}-${currency}`} price={unitPrice[currency]} currency={currency} />
            </section>

            <section id="reviews" className="cd-section" aria-labelledby="reviews-title">
              <h2 id="reviews-title">Customer reviews</h2>
              <div className="cd-reviews">
                <div className="cd-reviews__summary">
                  <p className="cd-reviews__average">{reviewCount ? averageRating.toFixed(1) : "–"}<span>/ 5</span></p>
                  <ReactStars key={`${product.id}-${averageRating}`} count={5} value={averageRating} size={20} isHalf edit={false} activeColor="#f57c1f" />
                  <p className="cd-reviews__count">{reviewCount ? `Based on ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet"}</p>
                  {breakdown && (
                    <ul className="cd-reviews__bars" aria-label="Ratings breakdown">
                      {breakdown.map(({ stars, count }) => <li key={stars}><span>{stars} ★</span><i><b style={{ width: `${(count / reviewCount) * 100}%` }} /></i><span>{count}</span></li>)}
                    </ul>
                  )}
                </div>
                <div className="cd-reviews__list">
                  {reviewLoading ? <ReviewsSkeleton /> : reviewError ? <p className="car-details__empty">Reviews are unavailable right now. Please try again later.</p> : reviews.length === 0 ? <p className="car-details__empty">Be the first to share your thoughts about this car.</p> : (
                    <div className="car-reviews__list">{reviews.map((item) => <article className="car-review" key={item.id}><ReactStars count={5} value={item.rating} size={18} edit={false} activeColor="#f57c1f" /><p>{item.comment}</p><div className="car-review__author"><span>{item.author.name}{item.isVerifiedPurchase && <span className="car-review__verified"><Check aria-hidden="true" />Verified buyer</span>}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long" })}</time></div></article>)}</div>
                  )}
                  <ReviewForm key={product.id} productId={product.id} />
                </div>
              </div>
            </section>
          </div>

          <aside className="cd-buy" aria-label="Price and purchase">
            <div className="cd-buy__card">
              <div className="cd-buy__top">
                <span className="cd-stock" data-in-stock={canBuy}>{canBuy ? (variant.stock <= 3 ? `Only ${variant.stock} left` : "In stock") : "Sold out"}</span>
                <CurrencyToggle label="Prices in" />
              </div>
              {dealActive && product.deal && <p className="cd-deal"><Clock aria-hidden="true" />Deal price · ends in {timeLeft(product.deal.endsAt)}</p>}
              <p className="cd-buy__price">{formatMoney(unitPrice[currency], currency)}</p>
              {saving > 0 && previousPrice && <p className="cd-buy__was"><del>{formatMoney(previousPrice[currency], currency)}</del><span>Save {formatMoney(saving, currency)}</span></p>}
              <a className="cd-buy__estimate" href="#finance"><CircleDollarSign aria-hidden="true" />Est. {formatMoney(Math.round(estimate), currency)}/mo · see estimate</a>

              {hasColors && (
                <fieldset className="cd-colors">
                  <legend>Colour: <strong>{variant.colorName}</strong></legend>
                  <div>
                    {variants.map((item) => (
                      <label key={item.id} data-selected={item.id === variant.id} data-sold-out={!item.inStock} title={`${item.colorName}${item.inStock ? "" : " (sold out)"}`}>
                        <input type="radio" className="sr-only" name="car-color" value={item.colorSlug} checked={item.id === variant.id} onChange={() => selectColor(item.colorSlug)} />
                        <span style={{ backgroundColor: item.color }} aria-hidden="true" />
                        <span className="sr-only">{item.colorName}{item.inStock ? "" : ", sold out"}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="cd-buy__purchase">
                <div className="cd-quantity">
                  <button type="button" onClick={() => changeQuantity(quantity - 1)} disabled={!canBuy || quantity <= 1} aria-label="Decrease quantity"><Minus aria-hidden="true" /></button>
                  <input aria-label="Quantity" type="number" min={1} max={maxQuantity} value={quantity} onChange={handleQuantityInput} disabled={!canBuy} />
                  <button type="button" onClick={() => changeQuantity(quantity + 1)} disabled={!canBuy || quantity >= maxQuantity} aria-label="Increase quantity"><Plus aria-hidden="true" /></button>
                </div>
                <button type="button" className="cd-button cd-button--secondary" onClick={handleAddToCart} disabled={!canBuy}><ShoppingCart aria-hidden="true" />Add to cart</button>
              </div>
              <button type="button" className="cd-button" onClick={handleBuyNow} disabled={!canBuy}><ShoppingBag aria-hidden="true" />{canBuy ? "Buy now" : "Sold out"}</button>

              <ul className="cd-trust">
                <li><ShieldCheck aria-hidden="true" /><span><strong>Secure card payment</strong>Processed by Stripe. You're charged once per order.</span></li>
                {product.warranty && <li><BadgeCheck aria-hidden="true" /><span><strong>{product.warranty}</strong>Included with this car.</span></li>}
                <li><Truck aria-hidden="true" /><span><strong>Delivery arranged after payment</strong>Our team contacts you to agree a time.</span></li>
                <li><Undo2 aria-hidden="true" /><span><strong>Clear return policy</strong><Link to="/return-refund-policy">Read our return &amp; refund policy</Link></span></li>
              </ul>
            </div>
            <Link className="cd-contact" to="/contact" state={{ from: location.pathname }}>
              <MessageCircle aria-hidden="true" /><span><strong>Questions about this car?</strong>Talk to our team about test drives, delivery or trade-ins.</span><ArrowRight aria-hidden="true" />
            </Link>
          </aside>
        </div>

        <section className="cd-similar" aria-labelledby="similar-cars-title">
          <div className="cd-section__heading"><h2 id="similar-cars-title">Similar cars</h2><Link className="car-details__text-link" to="/products">View all cars <ArrowRight aria-hidden="true" /></Link></div>
          {similarLoading ? <SimilarCarsSkeleton /> : similarError ? <p className="car-details__empty">More cars are unavailable right now.</p> : similarCars.length === 0 ? <p className="car-details__empty">No similar cars yet.</p> : (
            <div className="cd-similar__grid">{similarCars.slice(0, 4).map((car) => <NewArrivalCard key={car.id} car={car} badgeLabel={car.condition ?? car.brand} previewLabel={car.brand} />)}</div>
          )}
        </section>
      </div>

      {/* Phones: the price and the main action stay in reach while scrolling. */}
      <div className="cd-mobile-bar">
        <div><span>{product.name}</span><strong>{formatMoney(unitPrice[currency], currency)}</strong></div>
        <button type="button" className="cd-button" onClick={handleBuyNow} disabled={!canBuy}>{canBuy ? "Buy now" : "Sold out"}</button>
      </div>
    </main>
  );
};

export default ViewDetails;
