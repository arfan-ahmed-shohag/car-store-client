import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { PageSkeleton } from "../pages/dashboard/components/DashboardSkeletons";

// Admin screens load on demand, so storefront visitors never download them.
const AdminDashboard = lazy(() => import("../pages/dashboard/admin/adminDashboard/AdminDashboard"));
const AdminProducts = lazy(() => import("../pages/dashboard/admin/products/AdminProducts"));
const AdminProductEditor = lazy(() => import("../pages/dashboard/admin/products/AdminProductEditor"));
const AdminOrders = lazy(() => import("../pages/dashboard/admin/orders/AdminOrders"));
const AdminCustomers = lazy(() => import("../pages/dashboard/admin/customers/AdminCustomers"));
const ProductSettings = lazy(() => import("../pages/dashboard/admin/settings/ProductSettings"));
const StorefrontContent = lazy(() => import("../pages/dashboard/admin/storefront/StorefrontContent"));
const AdminCoupons = lazy(() => import("../pages/dashboard/admin/coupons/AdminCoupons"));
const AdminCheckoutSettings = lazy(() => import("../pages/dashboard/admin/checkout/AdminCheckoutSettings"));
const AdminProfile = lazy(() => import("../pages/dashboard/admin/account/AdminAccount").then((module) => ({ default: module.AdminProfile })));
const AdminCreateAccount = lazy(() => import("../pages/dashboard/admin/account/AdminAccount").then((module) => ({ default: module.AdminCreateAccount })));

const page = (Component: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<PageSkeleton />}>
    <Component />
  </Suspense>
);

export const AdminPath = [
  { name: "Dashboard", path: "dashboard", element: page(AdminDashboard) },
  { name: "Products", path: "get-all-products", element: page(AdminProducts) },
  { name: "Orders", path: "all-orders", element: page(AdminOrders) },
  { name: "Users", path: "get-all-user", element: page(AdminCustomers) },
  { name: "Create Product", path: "create-product", element: page(AdminProductEditor) },
  { name: "Create Admin", path: "create-admin", element: page(AdminCreateAccount) },
  { name: "Profile", path: "profile", element: page(AdminProfile) },
  { name: "Update Product", path: "update-product/:id", element: page(AdminProductEditor) },
  { name: "Product Settings", path: "product-settings", element: page(ProductSettings) },
  { name: "Storefront", path: "storefront", element: page(StorefrontContent) },
  { name: "Coupons", path: "coupons", element: page(AdminCoupons) },
  { name: "Delivery & payment", path: "checkout-settings", element: page(AdminCheckoutSettings) },
];
