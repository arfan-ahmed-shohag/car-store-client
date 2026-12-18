import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Search, X } from "lucide-react";
import { money, displayDate, type DemoOrder } from "./adminDemoData";
import { useAdminDemo } from "./adminDemoContext";

export function AdminPageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return <div className="admin-page-heading"><div><p className="admin-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p></div><div className="admin-page-heading__actions"><span className="admin-demo-label"><span />Demo workspace</span>{children}</div></div>;
}
export function AdminBadge({ children, tone }: { children: ReactNode; tone?: string }) {
  const value = tone ?? String(children).toLowerCase().replace(/ /g, "-");
  return <span className={`admin-badge admin-badge--${value}`}><span aria-hidden="true" />{children}</span>;
}
export function AdminSearch({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="admin-search"><Search aria-hidden="true" /><span className="sr-only">{placeholder}</span><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
export function AdminEmpty({ title = "No results found", description = "Try another search or clear your filters." }: { title?: string; description?: string }) {
  return <div className="admin-empty"><Search aria-hidden="true" /><h3>{title}</h3><p>{description}</p></div>;
}
export function AdminModal({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: ReactNode }) {
  const returnFocus = useRef<HTMLElement | null>(null);
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="admin-modal__overlay" /><Dialog.Content className="admin-modal" aria-modal="true" onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }} onCloseAutoFocus={(event) => { event.preventDefault(); if (returnFocus.current?.isConnected) returnFocus.current.focus(); }}><div className="admin-modal__heading"><div><Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description></div><Dialog.Close className="admin-icon-button" aria-label="Close dialog"><X aria-hidden="true" /></Dialog.Close></div>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function AdminCustomerAvatar({ name, color = "peach" }: { name: string; color?: string }) {
  return <span className={`admin-avatar admin-avatar--${color}`} aria-hidden="true">{name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>;
}
export function AdminOrdersTable({ orders, compact = false }: { orders: DemoOrder[]; compact?: boolean }) {
  const { customers, products } = useAdminDemo();
  const [selected, setSelected] = useState<DemoOrder | null>(null);
  const customer = customers.find((item) => item.id === selected?.customerId);
  const product = products.find((item) => item.id === selected?.productId);
  return <>
    <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th>{!compact && <th>Vehicle</th>}<th>Payment</th><th>Status</th><th className="admin-table__right">Total</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{orders.map((order) => {
      const buyer = customers.find((item) => item.id === order.customerId);
      const car = products.find((item) => item.id === order.productId);
      return <tr key={order.id}><td><button type="button" className="admin-order-link" onClick={() => setSelected(order)}>#{order.id}</button><span className="admin-cell-note">{displayDate(order.date)}</span></td><td><div className="admin-person"><AdminCustomerAvatar name={buyer?.name ?? "Customer"} color={buyer?.color} /><div><span>{buyer?.name ?? "Customer"}</span><span className="admin-cell-note">{buyer?.email}</span></div></div></td>{!compact && <td>{car?.name ?? "Vehicle"}</td>}<td><AdminBadge>{order.payment}</AdminBadge></td><td><AdminBadge>{order.status}</AdminBadge></td><td className="admin-table__right admin-table__amount">{money(order.total)}</td><td><button type="button" className="admin-icon-button" aria-label={`View order ${order.id}`} onClick={() => setSelected(order)}><ArrowUpRight aria-hidden="true" /></button></td></tr>;
    })}</tbody></table></div>
    <AdminModal open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }} title={`Order #${selected?.id ?? ""}`} description="Sample order details for this dashboard preview.">
      {selected && <div className="admin-modal__body"><div className="admin-order-summary"><AdminBadge>{selected.status}</AdminBadge><span>{displayDate(selected.date)}</span></div><div className="admin-order-product">{product?.images[0] && <img src={product.images[0]} alt={product.name} />}<div><h3>{product?.name ?? "Vehicle"}</h3><p>Quantity: {selected.quantity}</p></div><strong>{money(selected.total)}</strong></div><dl className="admin-detail-list"><div><dt>Customer</dt><dd>{customer?.name}</dd></div><div><dt>Email</dt><dd>{customer?.email}</dd></div><div><dt>Payment</dt><dd><AdminBadge>{selected.payment}</AdminBadge></dd></div><div><dt>Order total</dt><dd>{money(selected.total)}</dd></div></dl><p className="admin-form-note">This preview does not process orders or payments.</p><div className="admin-modal__actions"><Link className="admin-button admin-button--primary" to="/admin/all-orders" onClick={() => setSelected(null)}>View all orders <ArrowUpRight aria-hidden="true" /></Link></div></div>}
    </AdminModal>
  </>;
}
