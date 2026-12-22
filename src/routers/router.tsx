import { createBrowserRouter, Navigate } from "react-router";
import App from "../App";
import Products from "../pages/products/Products";
import ViewDetails from "../pages/viewDetails/ViewDetails";
import Dashboard from "../pages/dashboard/Dashboard";
import { routerGenerator } from "../utils/routerGenerator";
import { AdminPath } from "./admin.router";
import { userRouterPath } from "./user.router";
import Login from "../pages/login/Login";
import ForgotPassword from "../pages/passwordReset/ForgotPassword";
import ResetPassword from "../pages/passwordReset/ResetPassword";
import Registration from "../pages/registratio/Registration";
import ProtectedRoute from "../layout/ProtectedRoute";
import Home from "../pages/home/Home";
import VerifyOrder from "../pages/verifyOrder/VerifyOrder";
import Cart from "../pages/cart/Cart";
import Checkout from "../pages/checkout/Checkout";
import Wishlist from "../pages/wishlist/Wishlist";
import Compare from "../pages/compare/Compare";
import Contact from "../pages/contact/Contact";
import About from "../pages/about/About";
import Faq from "../pages/faq/Faq";
import PrivacyPolicy from "../pages/privacyPolicy/PrivacyPolicy";
import TermsAndConditions from "../pages/termsAndConditions/TermsAndConditions";
import ReturnRefundPolicy from "../pages/returnRefundPolicy/ReturnRefundPolicy";
import CancellationPolicy from "../pages/cancellationPolicy/CancellationPolicy";
import NotFound from "../pages/notFound/NotFound";
import RouteError from "../pages/notFound/RouteError";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "products",
        element: <Products />,
      },
      {
        path: "view-details/:id",
        element: <ViewDetails />,
      },
      {
        path: "cart",
        element: <Cart />,
      },
      {
        path: "wishlist",
        element: <Wishlist />,
      },
      {
        path: "compare",
        element: <Compare />,
      },
      {
        path: "checkout",
        element: (
          <ProtectedRoute>
            <Checkout />
          </ProtectedRoute>
        ),
      },
      {
        path: "verify-order",
        element: (
          <ProtectedRoute>
            <VerifyOrder />
          </ProtectedRoute>
        ),
      },
      {
        path: "contact",
        element: <Contact />,
      },
      {
        path: "about",
        element: <About />,
      },
      {
        path: "faq",
        element: <Faq />,
      },
      {
        path: "privacy-policy",
        element: <PrivacyPolicy />,
      },
      {
        path: "terms-and-conditions",
        element: <TermsAndConditions />,
      },
      {
        path: "return-refund-policy",
        element: <ReturnRefundPolicy />,
      },
      {
        path: "cancellation-policy",
        element: <CancellationPolicy />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
  {
    path: "/login",
    errorElement: <RouteError />,
    element: <Login />,
  },
  {
    path: "/forgot-password",
    errorElement: <RouteError />,
    element: <ForgotPassword />,
  },
  {
    path: "/reset-password",
    errorElement: <RouteError />,
    element: <ResetPassword />,
  },
  {
    path: "/registration",
    errorElement: <RouteError />,
    element: <Registration />,
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute role="admin">
        <Dashboard />
      </ProtectedRoute>
    ),
    errorElement: <RouteError />,
    children: [{ index: true, element: <Navigate to="dashboard" replace /> }, ...routerGenerator(AdminPath)],
  },
  {
    path: "/user",
    element: (
      <ProtectedRoute role="user">
        <Dashboard />
      </ProtectedRoute>
    ),
    errorElement: <RouteError />,
    children: [{ index: true, element: <Navigate to="dashboard" replace /> }, ...routerGenerator(userRouterPath)],
  },
]);
