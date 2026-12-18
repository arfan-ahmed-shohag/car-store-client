import AdminDashboard from "../pages/dashboard/admin/adminDashboard/AdminDashboard";
import { AdminCreateAccount, AdminProfile } from "../pages/dashboard/admin/account/AdminAccount";
import AdminProducts from "../pages/dashboard/admin/products/AdminProducts";
import AdminOrders from "../pages/dashboard/admin/orders/AdminOrders";
import AdminCustomers from "../pages/dashboard/admin/customers/AdminCustomers";
import AdminProductEditor from "../pages/dashboard/admin/products/AdminProductEditor";
import ProductSettings from "../pages/dashboard/admin/settings/ProductSettings";

export const AdminPath = [
  {
    name: "Dashboard",
    path: "dashboard",
    element: <AdminDashboard />,
  },
  {
    name: "Products",
    path: "get-all-products",
    element: <AdminProducts />,
  },
  {
    name: "Orders",
    path: "all-orders",
    element: <AdminOrders />,
  },
  {
    name: "Users",
    path: "get-all-user",
    element: <AdminCustomers />,
  },
  {
    name: "Create Product",
    path: "create-product",
    element: <AdminProductEditor />,
  },
  {
    name: "Create Admin",
    path: "create-admin",
    element: <AdminCreateAccount />,
  },
  {
    name: "Profile",
    path: "profile",
    element: <AdminProfile />,
  },
  {
    name: "Update Product",
    path: "update-product/:id",
    element: <AdminProductEditor />,
  },
  {
    name: "Product Settings",
    path: "product-settings",
    element: <ProductSettings />,
  },
];
