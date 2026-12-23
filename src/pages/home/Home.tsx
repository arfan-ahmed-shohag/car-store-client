import { Banner, type BannerSlide } from "./components/Banner";
import ShopByBrand, { type ShopBrand } from "./components/ShopByBrand";
import NewArrivals from "./components/NewArrivals";
import PromotionalOffers from "./components/PromotionalOffers";
import FeaturedCars from "./components/FeaturedCars";
import NewsletterDeal from "./components/NewsletterDeal";
import ExploreCars from "./components/ExploreCars";
import CarCta from "./components/CarCta";
import type { PromotionalOffer } from "./data/promotionalOffers";
import { BrandsSkeleton, CtaSkeleton, HeroSkeleton, NewsletterSkeleton, PromotionsSkeleton } from "./components/HomeSkeletons";
import { useEffect, useState } from "react";
import { useGetHomeContentQuery } from "../../redux/fetchers/products/productApi";
import { readHomeCache, writeHomeCache } from "./homeCache";
import "./Home.css";

/**
 * Everything on the home page comes from one request (GET /content/home), managed from the
 * admin dashboard. Hero, brands, promotions, newsletter and CTA keep their built-in copy
 * as a fallback; product sections only ever show real, buyable products.
 *
 * Returning visitors see the last saved copy at once while the request refreshes it, so the
 * page never waits on the network; first-time visitors see skeletons.
 */
const Home = () => {
  const { data: fresh, isLoading: requesting } = useGetHomeContentQuery();
  const [cached] = useState(readHomeCache);
  const data = fresh ?? cached;
  const isLoading = requesting && !cached;

  useEffect(() => {
    if (fresh) writeHomeCache(fresh);
  }, [fresh]);

  const slides: BannerSlide[] | undefined = data?.heroSlides.map((slide) => ({ ...slide, image: slide.imageUrl }));
  const brands: ShopBrand[] | undefined = data?.brands.length
    ? data.brands.map((brand) => ({ id: brand.id, slug: brand.slug, name: brand.name, logo: brand.logoUrl ?? "", logoScale: brand.logoScale ?? undefined }))
    : undefined;
  const offers: PromotionalOffer[] | undefined = data?.promotions.length
    ? data.promotions.map((promotion) => ({
      id: promotion.id,
      eyebrow: promotion.eyebrow ?? "",
      title: promotion.title,
      description: promotion.description ?? "",
      image: promotion.imageUrl,
      imageAlt: promotion.imageAlt,
      buttonLabel: promotion.buttonLabel,
      href: promotion.href,
    }))
    : undefined;

  return (
    <div className="home-page bg-background text-foreground" aria-busy={isLoading}>
      {isLoading ? <HeroSkeleton /> : <Banner slides={slides} />}
      {isLoading ? <BrandsSkeleton /> : <ShopByBrand brands={brands} />}
      <NewArrivals cars={data?.newArrivals ?? []} loading={isLoading} />
      {isLoading ? <PromotionsSkeleton /> : <PromotionalOffers offers={offers} />}
      <FeaturedCars cars={data?.featured ?? []} loading={isLoading} />
      {isLoading ? <NewsletterSkeleton /> : <NewsletterDeal newsletter={data?.newsletter} deal={data?.deal} />}
      <ExploreCars cars={data?.explore ?? []} loading={isLoading} />
      {isLoading ? <CtaSkeleton /> : <CarCta content={data?.cta ?? undefined} />}
    </div>
  );
};

export default Home;
