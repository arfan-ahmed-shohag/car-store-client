import { Sk } from "../../../components/skeleton/Sk";
import "./Banner.css";
import "./ShopByBrand.css";
import "./PromotionalOffers.css";
import "./NewsletterDeal.css";
import "./CarCta.css";

/*
 * Placeholders for the admin-managed home sections while GET /content/home loads. Each one
 * reuses its section's own classes, so the page keeps its final shape and never flashes the
 * built-in fallback copy first.
 */

export function HeroSkeleton() {
  return (
    <section className="hero-slider" aria-hidden="true">
      <div className="hero-slide__container">
        <div className="hero-slide__copy">
          <Sk w="32%" h={18} className="sk--dark" style={{ marginBottom: 28 }} />
          <Sk w="88%" h="clamp(36px, 3.8vw, 72px)" className="sk--dark" style={{ marginBottom: 12 }} />
          <Sk w="62%" h="clamp(36px, 3.8vw, 72px)" className="sk--dark" style={{ marginBottom: 32 }} />
          <Sk w="74%" h={18} className="sk--dark" style={{ marginBottom: 12 }} />
          <Sk w="52%" h={18} className="sk--dark" style={{ marginBottom: 40 }} />
          <Sk w={180} h={52} className="sk--dark" />
        </div>
      </div>
    </section>
  );
}

export function BrandsSkeleton() {
  return (
    <section className="home-section shop-by-brand" aria-hidden="true">
      <div className="home-container shop-by-brand__container">
        <h2 className="home-section__heading shop-by-brand__title">Shop by brand</h2>
        <div className="shop-by-brand__slider">
          <div className="shop-by-brand__viewport">
            <ul className="shop-by-brand__track">
              {Array.from({ length: 7 }, (_, index) => (
                <li key={index} className="shop-by-brand__item">
                  <div className="shop-by-brand__image" style={{ position: "relative" }}><Sk className="sk-fill" /></div>
                  <Sk w="55%" h={18} className="sk-center" style={{ marginTop: 17 }} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PromotionsSkeleton() {
  return (
    <section className="home-section promotional-offers" aria-hidden="true">
      <div className="home-container promotional-offers__container">
        <ul className="promotional-offers__grid">
          {[0, 1, 2, 3].map((index) => (
            <li key={index}>
              <div className="promo-offer">
                <Sk className="sk-fill" style={{ zIndex: -1 }} />
                <div className="promo-offer__copy">
                  <Sk w="34%" h={18} className="sk--ink" style={{ marginBottom: 12 }} />
                  <Sk w="82%" h={28} className="sk--ink" style={{ marginBottom: 8 }} />
                  <Sk w="58%" h={28} className="sk--ink" style={{ marginBottom: 16 }} />
                  <Sk w="90%" h={14} className="sk--ink" style={{ marginBottom: 8 }} />
                  <Sk w="70%" h={14} className="sk--ink" style={{ marginBottom: 24 }} />
                  <Sk w={134} h={44} className="sk--ink" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function NewsletterSkeleton() {
  return (
    <section className="home-section newsletter-deal" aria-hidden="true">
      <div className="newsletter-deal__panel">
        <div className="newsletter-deal__background" style={{ background: "rgb(8 15 25)" }} />
        <div className="home-container">
          <div className="newsletter-deal__intro">
            <Sk w="58%" h={32} className="sk--dark sk-center" />
            <Sk w="80%" h={14} className="sk--dark sk-center" style={{ marginTop: 18 }} />
            <Sk w="64%" h={14} className="sk--dark sk-center" style={{ marginTop: 8 }} />
            <Sk w="min(100%, 620px)" h={48} className="sk--dark sk-center" style={{ marginTop: 40 }} />
          </div>
          <div className="deal-of-day">
            <div className="deal-of-day__visual"><Sk w="80%" h={260} className="sk--ink sk-center" /></div>
            <div className="deal-of-day__details">
              <Sk w={110} h={12} className="sk--ink" style={{ marginBottom: 14 }} />
              <Sk w="70%" h={36} className="sk--ink" />
              <Sk w={84} h={14} className="sk--ink" style={{ marginTop: 16 }} />
              <Sk w={200} h={22} className="sk--ink" style={{ marginTop: 18 }} />
              <Sk w={264} h={62} className="sk--ink" style={{ marginTop: 30 }} />
              <Sk w={130} h={40} className="sk--ink" style={{ marginTop: 34 }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CtaSkeleton() {
  return (
    <section className="home-section car-cta" aria-hidden="true">
      <div className="home-container car-cta__container">
        <div className="car-cta__banner">
          <div className="car-cta__copy">
            <Sk w="46%" h={36} className="sk--dark sk-center" />
            <Sk w="62%" h={16} className="sk--dark sk-center" style={{ marginTop: 18 }} />
            <Sk w={170} h={48} className="sk--dark sk-center" style={{ marginTop: 28 }} />
          </div>
        </div>
      </div>
    </section>
  );
}
