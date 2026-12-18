import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { CatalogOptions, DemoCustomer, DemoOrder, DemoProduct } from "./adminDemoData";
interface AdminDemoState {
  options: CatalogOptions; setOptions: Dispatch<SetStateAction<CatalogOptions>>;
  products: DemoProduct[]; setProducts: Dispatch<SetStateAction<DemoProduct[]>>;
  orders: DemoOrder[]; setOrders: Dispatch<SetStateAction<DemoOrder[]>>;
  customers: DemoCustomer[]; setCustomers: Dispatch<SetStateAction<DemoCustomer[]>>;
}
export const AdminDemoContext = createContext<AdminDemoState | null>(null);
export function useAdminDemo() {
  const context = useContext(AdminDemoContext);
  if (!context) throw new Error("Admin preview must be rendered inside AdminDemoProvider");
  return context;
}
