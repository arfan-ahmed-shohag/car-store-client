import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { PageSkeleton } from "../pages/dashboard/components/DashboardSkeletons";
import { LazyPage } from "./lazyPage";

// Customer screens load on demand, like the admin ones.
const UserDashboard = lazy(() => import("../pages/dashboard/user/userDashboard/UserDashboard"));
const GetMyOrder = lazy(() => import("../pages/dashboard/user/getMyOrders/GetMyOrder"));
const UserProfile = lazy(() => import("../pages/dashboard/user/profile/UseProfile"));
const ShowReview = lazy(() => import("../pages/dashboard/user/showReview/ShowRevie"));

const page = (component: LazyExoticComponent<ComponentType>) => <LazyPage component={component} fallback={<PageSkeleton />} />;

export const userRouterPath = [
  { name: "Dashboard", path: "dashboard", element: page(UserDashboard) },
  { name: "Orders", path: "order", element: page(GetMyOrder) },
  { name: "Profile", path: "profile", element: page(UserProfile) },
  { name: "Review", path: "review", element: page(ShowReview) },
];
