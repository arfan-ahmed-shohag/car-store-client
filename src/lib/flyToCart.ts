/**
 * "Added to cart" animation: a copy of the car photo flies in an arc from where the shopper
 * clicked into the header's cart icon, which then gives a small bounce. Uses the Web
 * Animations API, so there's no extra dependency. With reduced motion, only the icon bounces.
 */

const VISIBLE_IMAGE = 'img[data-active="true"], img';

/** The photo to animate: the visible image inside the nearest of `containers` around the button. */
export function photoNear(trigger: Element | null | undefined, containers: string): HTMLImageElement | null {
  const box = trigger?.closest(containers);
  return box?.querySelector<HTMLImageElement>(VISIBLE_IMAGE) ?? null;
}

const cartIcon = () =>
  [...document.querySelectorAll<HTMLElement>("[data-cart-target]")].find((element) => element.getClientRects().length > 0) ?? null;

function bounce(target: HTMLElement) {
  target.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(0.94)" }, { transform: "scale(1)" }],
    { duration: 450, easing: "ease-out" },
  );
}

/** At least half of the element is inside the window. */
const onScreen = (rect: DOMRect) => {
  const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  return rect.width > 0 && visible >= rect.height / 2;
};

/**
 * @param source the car photo to fly.
 * @param trigger the clicked button: the flight starts there when the photo has scrolled off screen.
 */
export function flyToCart(source: HTMLImageElement | null, trigger?: Element | null) {
  const target = cartIcon();
  if (!target) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !source || !source.getClientRects().length) {
    bounce(target);
    return;
  }

  let from = source.getBoundingClientRect();
  let maxWidth = 260; // never bigger than a card thumbnail (the car page photo is large)
  if (!onScreen(from) && trigger) {
    // Photo is off screen (long page on a phone): a small copy rises from the button instead.
    const button = trigger.getBoundingClientRect();
    const size = Math.min(140, from.width || 140);
    const ratio = from.width ? from.height / from.width : 0.66;
    from = new DOMRect(button.left + button.width / 2 - size / 2, button.top + button.height / 2 - (size * ratio) / 2, size, size * ratio);
    maxWidth = size;
  }
  if (!onScreen(from)) {
    bounce(target);
    return;
  }

  const scale = Math.min(1, maxWidth / from.width);
  const width = from.width * scale;
  const height = from.height * scale;
  const startX = from.left + (from.width - width) / 2;
  const startY = from.top + (from.height - height) / 2;
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (startX + width / 2);
  const dy = to.top + to.height / 2 - (startY + height / 2);
  const lift = Math.min(160, Math.abs(dy) * 0.35 + 60); // height of the arc

  const flyer = document.createElement("img");
  flyer.src = source.currentSrc || source.src;
  flyer.alt = "";
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${width}px`,
    height: `${height}px`,
    objectFit: "cover",
    borderRadius: "10px",
    boxShadow: "0 18px 40px rgb(0 0 0 / 35%)",
    pointerEvents: "none",
    zIndex: "9999",
    willChange: "transform, opacity",
  });
  document.body.appendChild(flyer);

  const animation = flyer.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.12}px, ${dy * 0.12 - lift * 0.6}px) scale(0.9)`, opacity: 1, offset: 0.2 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - lift}px) scale(0.45)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.5, borderRadius: "50%", offset: 1 },
    ],
    { duration: 850, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" },
  );
  const finish = () => {
    flyer.remove();
    bounce(target);
  };
  animation.addEventListener("finish", finish, { once: true });
  animation.addEventListener("cancel", () => flyer.remove(), { once: true });
}
