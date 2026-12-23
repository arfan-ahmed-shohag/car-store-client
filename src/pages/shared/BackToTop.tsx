import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import "./BackToTop.css";

const SHOW_AFTER = 400; // px scrolled before the button appears
const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Bars fixed to the bottom of the screen that the button must sit above when they reach its corner.
const BOTTOM_BARS = ".cd-mobile-bar, .compare-bar";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      setVisible(window.scrollY > SHOW_AFTER);
      ringRef.current?.style.setProperty("stroke-dashoffset", String(CIRCUMFERENCE * (1 - progress)));

      let lift = 0;
      for (const bar of document.querySelectorAll<HTMLElement>(BOTTOM_BARS)) {
        const rect = bar.getBoundingClientRect();
        const fixed = getComputedStyle(bar).position === "fixed";
        if (fixed && rect.height > 0 && rect.right > window.innerWidth - 96) lift = Math.max(lift, window.innerHeight - rect.top);
      }
      buttonRef.current?.style.setProperty("--back-to-top-lift", `${lift}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Bars can appear without a scroll (adding a car to compare), so check again when the page changes.
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, []);

  const scrollUp = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`back-to-top${visible ? " back-to-top--visible" : ""}`}
      onClick={scrollUp}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <svg className="back-to-top__ring" viewBox="0 0 48 48" aria-hidden="true">
        <circle className="back-to-top__track" cx="24" cy="24" r={RADIUS} />
        <circle ref={ringRef} className="back-to-top__progress" cx="24" cy="24" r={RADIUS} strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE} />
      </svg>
      <ArrowUp className="back-to-top__icon" aria-hidden="true" />
    </button>
  );
}
