import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { Link } from "react-router";
import type { HeroSlide } from "../../../types/api";
import "./Banner.css";

export type BannerSlide = Pick<HeroSlide, "id" | "title" | "subtitle" | "description" | "detail" | "imageAlt" | "buttonLabel" | "href"> & { image: string };

// Shown until the admin-managed slides load, or if none are active.
const fallbackSlides: BannerSlide[] = [
  {
    id: "find-your-next-car",
    image: "/images/hero/service-and-repair.jpg",
    imageAlt: "A red sports car",
    subtitle: "Your next car starts here",
    title: "Find Your Next Car",
    description: "Explore cars that match your lifestyle and budget.",
    detail: "Compare your options and choose your next drive.",
    buttonLabel: "Explore cars",
    href: "/products",
  },
  {
    id: "drive-your-dream",
    image: "/images/hero/drive-your-dream.jpg",
    imageAlt: "A black sports car overlooking mountains at sunset",
    subtitle: "A car for every journey",
    title: "Drive Your Dream",
    description: "From daily commutes to weekend getaways.",
    detail: "Find the style, comfort, and performance you want.",
    buttonLabel: "Explore cars",
    href: "/products",
  },
];

export function Banner({ slides: providedSlides }: { slides?: BannerSlide[] }) {
  const slides = providedSlides?.length ? providedSlides : fallbackSlides;
  const [index, setActiveIndex] = useState(0);
  const activeIndex = Math.min(index, slides.length - 1);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const changeSlide = (direction: number) => {
    setActiveIndex((current) => (Math.min(current, slides.length - 1) + direction + slides.length) % slides.length);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      changeSlide(event.key === "ArrowRight" ? 1 : -1);
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const end = event.changedTouches[0];
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !end) return;

    const distanceX = start.x - end.clientX;
    const distanceY = start.y - end.clientY;

    if (Math.abs(distanceX) > 50 && Math.abs(distanceX) > Math.abs(distanceY)) {
      changeSlide(distanceX > 0 ? 1 : -1);
    }
  };

  return (
    <section
      className="hero-slider"
      aria-roledescription="carousel"
      aria-label="AutoSphere highlights"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => { touchStart.current = null; }}
    >
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;

        return (
          <div
            key={slide.id}
            id={`hero-slide-${slide.id}`}
            className="hero-slide"
            data-active={isActive}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}
            aria-hidden={!isActive}
          >
            <img
              src={slide.image}
              alt={slide.imageAlt}
              className="hero-slide__image"
              // The first slide is what visitors see first: download it before anything else.
              // (Lowercase HTML attribute: React 18 doesn't know the camel-case prop yet.)
              {...{ fetchpriority: index === 0 ? "high" : "low" }}
              decoding={index === 0 ? "sync" : "async"}
              draggable={false}
            />
            <div className="hero-slide__overlay" aria-hidden="true" />

            <div className="hero-slide__container">
              <div className="hero-slide__copy">
                <p className="hero-slide__subtitle hero-slide__reveal">{slide.subtitle}</p>
                <h1 className="hero-slide__title hero-slide__reveal">{slide.title}</h1>
                <p className="hero-slide__description hero-slide__reveal">
                  {slide.description}{slide.detail && <><br />{slide.detail}</>}
                </p>
                <div className="hero-slide__action hero-slide__reveal">
                  <Link to={slide.href} className="hero-slide__button" tabIndex={isActive ? 0 : -1}>
                    <span className="hero-slide__button-label">
                      <span>{slide.buttonLabel}</span>
                      <span aria-hidden="true">{slide.buttonLabel}</span>
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="hero-slider__pagination" role="group" aria-label="Choose a slide">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className="hero-slider__dot"
            data-active={index === activeIndex}
            aria-label={`Show slide ${index + 1}: ${slide.title}`}
            aria-controls={`hero-slide-${slide.id}`}
            aria-current={index === activeIndex ? "true" : undefined}
            onClick={() => setActiveIndex(index)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {slides[activeIndex].title}
      </p>
    </section>
  );
}
