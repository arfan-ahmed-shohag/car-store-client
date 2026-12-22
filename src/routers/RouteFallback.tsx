import "./RouteFallback.css";

/** Shown while a page's code downloads. It stays invisible for a moment, so fast loads don't flash a spinner. */
const RouteFallback = () => (
  <div className="route-fallback" aria-busy="true">
    <span className="route-fallback__spinner" aria-hidden="true" />
    <span className="sr-only" role="status">Loading…</span>
  </div>
);

export default RouteFallback;
