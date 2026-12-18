import { useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { LoaderCircle, Search, Star, X } from "lucide-react";
import type { OrderStatus, PaymentStatus } from "../../../types/api";
import { orderStatusLabel, PAYMENT_TONES, paymentStatusLabel } from "./dashboardFormat";
import "./DashboardWorkspace.css";

/** Shared building blocks for the customer and admin dashboards (styles in DashboardWorkspace.css). */

export function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return (
    <div className="admin-page-heading">
      <div><p className="admin-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p></div>
      {children && <div className="admin-page-heading__actions">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone }: { children: ReactNode; tone: string }) {
  return <span className={`admin-badge admin-badge--${tone}`}><span aria-hidden="true" />{children}</span>;
}
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={status.toLowerCase()}>{orderStatusLabel(status)}</Badge>;
}
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={PAYMENT_TONES[status] ?? "pending"}>{paymentStatusLabel(status)}</Badge>;
}

export function EmptyState({ title = "No results found", description = "Try another search or clear your filters.", children }: { title?: string; description?: string; children?: ReactNode }) {
  return <div className="admin-empty"><Search aria-hidden="true" /><h3>{title}</h3><p>{description}</p>{children}</div>;
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="admin-search">
      <Search aria-hidden="true" /><span className="sr-only">{placeholder}</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={100} />
    </label>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <div className="admin-loading" role="status"><LoaderCircle className="animate-spin" aria-hidden="true" />{label}</div>;
}

export function Modal({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: ReactNode }) {
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="admin-modal__overlay" />
        <Dialog.Content
          className="admin-modal"
          aria-modal="true"
          onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
          onCloseAutoFocus={(event) => { event.preventDefault(); if (returnFocus.current?.isConnected) returnFocus.current.focus(); }}
        >
          <div className="admin-modal__heading">
            <div><Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description></div>
            <Dialog.Close className="admin-icon-button" aria-label="Close dialog"><X aria-hidden="true" /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const AVATAR_COLORS = ["peach", "sage", "lavender", "sand"];

export function Avatar({ name, imageUrl, seed }: { name: string; imageUrl?: string | null; seed?: string }) {
  const initials = name.split(" ").filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "AS";
  const key = seed ?? name;
  const color = AVATAR_COLORS[[...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_COLORS.length];
  if (imageUrl) return <span className="admin-avatar admin-avatar--image" aria-hidden="true"><img src={imageUrl} alt="" /></span>;
  return <span className={`admin-avatar admin-avatar--${color}`} aria-hidden="true">{initials}</span>;
}

export function Stars({ value, label }: { value: number; label?: string }) {
  return (
    <span className="admin-stars" role="img" aria-label={label ?? `${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => <Star key={index} fill={index < Math.round(value) ? "currentColor" : "none"} aria-hidden="true" />)}
    </span>
  );
}
