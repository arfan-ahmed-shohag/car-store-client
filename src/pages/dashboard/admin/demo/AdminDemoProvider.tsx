import { useState, type ReactNode } from "react";
import { AdminDemoContext } from "./adminDemoContext";
import { initialCatalogOptions, initialCustomers, initialOrders, initialProducts } from "./adminDemoData";
import "../../components/DashboardWorkspace.css";
export default function AdminDemoProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState(initialCatalogOptions);
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [customers, setCustomers] = useState(initialCustomers);
  return <AdminDemoContext.Provider value={{ options, setOptions, products, setProducts, orders, setOrders, customers, setCustomers }}>{children}</AdminDemoContext.Provider>;
}
