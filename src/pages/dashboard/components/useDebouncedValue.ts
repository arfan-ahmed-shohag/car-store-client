import { useEffect, useState } from "react";

/** Returns `value` after it has stopped changing for `delay` ms, so typing doesn't fire a request per key. */
export function useDebouncedValue<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
