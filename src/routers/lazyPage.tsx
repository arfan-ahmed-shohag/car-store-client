import { Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";

/** Wraps an on-demand page in Suspense with the given loading placeholder. */
export function LazyPage({ component: Component, fallback }: { component: LazyExoticComponent<ComponentType>; fallback: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <Component />
    </Suspense>
  );
}
