import { Outlet, ScrollRestoration } from "react-router";
import BackToTop from "../pages/shared/BackToTop";

// Wraps every route: a new page opens at the top, while Back and Forward return to where the
// visitor was. Links that only change filters or the colour pass preventScrollReset.
export default function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <BackToTop />
    </>
  );
}
