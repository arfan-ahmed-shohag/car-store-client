import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import App from "../App";
import Home from "../pages/home/Home";
import { routerGenerator } from "../utils/routerGenerator";
import { AdminPath } from "./admin.router";
import { userRouterPath } from "./user.router";
import ProtectedRoute from "../layout/ProtectedRoute";
import NotFound from "../pages/notFound/NotFound";
import RouteError from "../pages/notFound/RouteError";
import RouteFallback from "./RouteFallback";
import { LazyPage } from "./lazyPage";
import RootLayout from "./RootLayout";

// Home ships in the main bundle; every other page downloads when it's first needed.
const loaders = {
  products: () => import("../pages/products/Products"),
  details: () => import("../pages/viewDetails/ViewDetails"),
  cart: () => import("../pages/cart/Cart"),
  wishlist: () => import("../pages/wishlist/Wishlist"),
  compare: () => import("../pages/compare/Compare"),
  checkout: () => import("../pages/checkout/Checkout"),
  verifyOrder: () => import("../pages/verifyOrder/VerifyOrder"),
  trackOrder: () => import("../pages/orderTracking/TrackOrder"),
  contact: () => import("../pages/contact/Contact"),
  about: () => import("../pages/about/About"),
  faq: () => import("../pages/faq/Faq"),
  privacy: () => import("../pages/privacyPolicy/PrivacyPolicy"),
  terms: () => import("../pages/termsAndConditions/TermsAndConditions"),
  returns: () => import("../pages/returnRefundPolicy/ReturnRefundPolicy"),
  cancellation: () => import("../pages/cancellationPolicy/CancellationPolicy"),
  login: () => import("../pages/login/Login"),
  forgotPassword: () => import("../pages/passwordReset/ForgotPassword"),
  resetPassword: () => import("../pages/passwordReset/ResetPassword"),
  registration: () => import("../pages/registratio/Registration"),
  dashboard: () => import("../pages/dashboard/Dashboard"),
};

const Products = lazy(loaders.products);
const ViewDetails = lazy(loaders.details);
const Cart = lazy(loaders.cart);
const Wishlist = lazy(loaders.wishlist);
const Compare = lazy(loaders.compare);
const Checkout = lazy(loaders.checkout);
const VerifyOrder = lazy(loaders.verifyOrder);
const TrackOrder = lazy(loaders.trackOrder);
const Contact = lazy(loaders.contact);
const About = lazy(loaders.about);
const Faq = lazy(loaders.faq);
const PrivacyPolicy = lazy(loaders.privacy);
const TermsAndConditions = lazy(loaders.terms);
const ReturnRefundPolicy = lazy(loaders.returns);
const CancellationPolicy = lazy(loaders.cancellation);
const Login = lazy(loaders.login);
const ForgotPassword = lazy(loaders.forgotPassword);
const ResetPassword = lazy(loaders.resetPassword);
const Registration = lazy(loaders.registration);
const Dashboard = lazy(loaders.dashboard);

// Once the first page has loaded and the browser is idle, fetch the storefront pages in the
// background, so moving around the site later never waits for a download.
const warmUp = () => {
  const run = () => Object.values(loaders).forEach((load) => void load().catch(() => undefined));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 5000 });
  else setTimeout(run, 2000);
};
if (document.readyState === "complete") warmUp();
else window.addEventListener("load", warmUp, { once: true });

const page = (component: LazyExoticComponent<ComponentType>) => <LazyPage component={component} fallback={<RouteFallback />} />;
const fullPage = (component: LazyExoticComponent<ComponentType>) => <LazyPage component={component} fallback={null} />;

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      {
        path: "/",
        element: <App />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Home /> },
          { path: "products", element: page(Products) },
          { path: "view-details/:id", element: page(ViewDetails) },
          { path: "cart", element: page(Cart) },
          { path: "wishlist", element: page(Wishlist) },
          { path: "compare", element: page(Compare) },
          { path: "checkout", element: <ProtectedRoute>{page(Checkout)}</ProtectedRoute> },
          { path: "verify-order", element: <ProtectedRoute>{page(VerifyOrder)}</ProtectedRoute> },
          { path: "track-order", element: page(TrackOrder) },
          { path: "contact", element: page(Contact) },
          { path: "about", element: page(About) },
          { path: "faq", element: page(Faq) },
          { path: "privacy-policy", element: page(PrivacyPolicy) },
          { path: "terms-and-conditions", element: page(TermsAndConditions) },
          { path: "return-refund-policy", element: page(ReturnRefundPolicy) },
          { path: "cancellation-policy", element: page(CancellationPolicy) },
          { path: "*", element: <NotFound /> },
        ],
      },
      { path: "/login", errorElement: <RouteError />, element: fullPage(Login) },
      { path: "/forgot-password", errorElement: <RouteError />, element: fullPage(ForgotPassword) },
      { path: "/reset-password", errorElement: <RouteError />, element: fullPage(ResetPassword) },
      { path: "/registration", errorElement: <RouteError />, element: fullPage(Registration) },
      {
        path: "/admin",
        element: <ProtectedRoute role="admin">{fullPage(Dashboard)}</ProtectedRoute>,
        errorElement: <RouteError />,
        children: [{ index: true, element: <Navigate to="dashboard" replace /> }, ...routerGenerator(AdminPath)],
      },
      {
        path: "/user",
        element: <ProtectedRoute role="user">{fullPage(Dashboard)}</ProtectedRoute>,
        errorElement: <RouteError />,
        children: [{ index: true, element: <Navigate to="dashboard" replace /> }, ...routerGenerator(userRouterPath)],
      },
    ],
  },
]);
