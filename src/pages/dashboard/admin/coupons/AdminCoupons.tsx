import { useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Shuffle, Trash2, Truck } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { AdminSelect } from "../../components/AdminControls";
import { Badge, EmptyState, Modal, PageHeading, SearchField } from "../../components/DashboardUi";
import DashboardPagination from "../../components/DashboardPagination";
import { formatDate } from "../../components/dashboardFormat";
import { useDebouncedValue } from "../../components/useDebouncedValue";
import { useGetAdminProductsQuery } from "../../../../redux/fetchers/admin/adminApi";
import { useCreateCouponMutation, useDeleteCouponMutation, useGetCouponsQuery, useUpdateCouponMutation, type CouponFilter } from "../../../../redux/fetchers/admin/couponApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";
import type { Coupon } from "../../../../types/api";
import { COUPON_STATE, describeDiscount, draftFromCoupon, draftToInput, generateCouponCode, newCouponDraft, type CouponDraft } from "./couponDraft";

const PAGE_SIZE = 10;
const FILTERS: { value: CouponFilter | ""; label: string }[] = [
  { value: "", label: "All coupons" },
  { value: "ACTIVE", label: "Active" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "EXPIRED", label: "Expired" },
  { value: "INACTIVE", label: "Inactive" },
];

export default function AdminCoupons() {
  const [search, setSearch] = useState("");
  const [state, setState] = useState<CouponFilter | "">("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim());
  const { data, isLoading, isFetching, isError, refetch } = useGetCouponsQuery({ page, limit: PAGE_SIZE, search: debouncedSearch || undefined, state: state || undefined });
  const [createCoupon, { isLoading: creating }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: updating }] = useUpdateCouponMutation();
  const [deleteCoupon, { isLoading: deleting }] = useDeleteCouponMutation();
  const [draft, setDraft] = useState<CouponDraft | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<Coupon | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const debouncedProduct = useDebouncedValue(productSearch.trim());
  const choosingProduct = draft?.scope === "PRODUCT";
  const { data: products } = useGetAdminProductsQuery({ limit: 20, search: debouncedProduct || undefined }, { skip: !choosingProduct });
  const coupons = data?.items ?? [];
  const saving = creating || updating;

  const update = <Key extends keyof CouponDraft>(key: Key, value: CouponDraft[Key]) => setDraft((current) => (current ? { ...current, [key]: value } : current));
  const open = (coupon?: Coupon) => { setError(""); setProductSearch(""); setDraft(coupon ? draftFromCoupon(coupon) : newCouponDraft()); };
  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setPage(1); };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    // Quick checks for a clear message; the API checks every rule again.
    if (draft.scope === "PRODUCT" && !draft.productId) return setError("Choose the car this coupon applies to.");
    if (!draft.endsAt) return setError("Choose when the coupon ends.");
    setError("");
    try {
      const body = draftToInput(draft);
      if (draft.id) await updateCoupon({ id: draft.id, body }).unwrap();
      else await createCoupon(body).unwrap();
      toast.success(draft.id ? `Coupon ${body.code} updated.` : `Coupon ${body.code} created.`);
      setDraft(null);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save this coupon."));
    }
  };

  const toggle = async (coupon: Coupon) => {
    try {
      await updateCoupon({ id: coupon.id, body: { ...draftToInput(draftFromCoupon(coupon)), active: !coupon.active } }).unwrap();
      toast.success(coupon.active ? `${coupon.code} is paused.` : `${coupon.code} is active again.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't update this coupon."));
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await deleteCoupon(removing.id).unwrap();
      toast.success(`Coupon ${removing.code} deleted.`);
      setRemoving(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't delete this coupon."));
    }
  };

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Discounts" title="Coupons" description="Create discount codes for the whole order or a single car, and choose how long and how often they work.">
        <Link className="admin-button admin-button--secondary" to="/admin/checkout-settings"><Truck aria-hidden="true" />Delivery & payment</Link>
        <button type="button" className="admin-button admin-button--primary" onClick={() => open()}><Plus aria-hidden="true" />New coupon</button>
      </PageHeading>

      <section className="admin-panel" aria-label="Coupons" aria-busy={isFetching}>
        <div className="admin-tabs" aria-label="Filter coupons">
          {FILTERS.map((filter) => (
            <button key={filter.value || "all"} type="button" aria-pressed={state === filter.value} onClick={() => resetPage(setState)(filter.value)}>{filter.label}</button>
          ))}
        </div>
        <div className="admin-table-toolbar">
          <SearchField value={search} onChange={resetPage(setSearch)} placeholder="Search coupon code…" />
        </div>
        {isLoading ? <TableSkeleton rows={4} label="Loading coupons…" columns={["Code", "Discount", "Applies to", "Valid", "Used", "Status", { label: "Actions", right: true }]} /> : isError ? (
          <EmptyState title="We couldn't load coupons" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : coupons.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Discount</th><th>Applies to</th><th>Valid</th><th>Used</th><th>Status</th><th className="admin-table__right">Actions</th></tr></thead>
              <tbody>
                {coupons.map((coupon) => {
                  const discount = describeDiscount(coupon);
                  const status = COUPON_STATE[coupon.state];
                  return (
                    <tr key={coupon.id}>
                      <td><strong className="admin-coupon-code">{coupon.code}</strong>{coupon.description && <span className="admin-cell-note">{coupon.description}</span>}</td>
                      <td><span>{discount.main}</span>{discount.note && <span className="admin-cell-note">{discount.note}</span>}</td>
                      <td>
                        <span>{coupon.product ? coupon.product.name : "Whole order"}</span>
                        {coupon.minOrder?.USD ? <span className="admin-cell-note">Min. {formatMoney(coupon.minOrder.USD, "USD")}</span> : null}
                      </td>
                      <td><span>{formatDate(coupon.startsAt)}</span><span className="admin-cell-note">until {formatDate(coupon.endsAt)}</span></td>
                      <td>
                        <span>{coupon.usedCount}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}</span>
                        <span className="admin-cell-note">{coupon.perUserLimit ? `${coupon.perUserLimit} per customer` : "No per-customer limit"}</span>
                      </td>
                      <td><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td><div className="admin-row-actions">
                        <button type="button" className="admin-switch" role="switch" aria-checked={coupon.active} aria-label={coupon.active ? `Pause ${coupon.code}` : `Activate ${coupon.code}`} title={coupon.active ? "Pause coupon" : "Activate coupon"} onClick={() => toggle(coupon)} disabled={updating}><span /></button>
                        <button type="button" className="admin-icon-button" aria-label={`Edit ${coupon.code}`} onClick={() => open(coupon)}><Pencil aria-hidden="true" /></button>
                        <button type="button" className="admin-icon-button" aria-label={`Delete ${coupon.code}`} onClick={() => setRemoving(coupon)}><Trash2 aria-hidden="true" /></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={search || state ? "No coupons found" : "No coupons yet"} description={search || state ? "Try another search or filter." : "Create a coupon to give customers a discount at checkout."}>
            {!search && !state && <button type="button" className="admin-button admin-button--primary" onClick={() => open()}><Plus aria-hidden="true" />New coupon</button>}
          </EmptyState>
        )}
        <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data?.meta.total ?? 0} onChange={setPage} /></div>
      </section>

      <Modal open={draft !== null} onOpenChange={(value) => { if (!value) setDraft(null); }} title={draft?.id ? `Edit ${draft.code}` : "New coupon"} description="Customers enter the code at checkout. Every rule is checked when the order is placed.">
        {draft && (
          <form className="admin-modal__body admin-form" onSubmit={submit}>
            <div className="admin-field-grid">
              <label className="admin-field"><span>Code *</span>
                <div className="admin-input-action">
                  <input value={draft.code} onChange={(event) => update("code", event.target.value.toUpperCase().replace(/\s/g, ""))} maxLength={40} required placeholder="WELCOME10" autoComplete="off" />
                  <button type="button" className="admin-icon-button" onClick={() => update("code", generateCouponCode())} aria-label="Generate a code" title="Generate a code"><Shuffle aria-hidden="true" /></button>
                </div>
                <small>Letters, numbers, dashes and underscores.</small>
              </label>
              <label className="admin-field"><span>Description</span><input value={draft.description} onChange={(event) => update("description", event.target.value)} maxLength={200} placeholder="New customer welcome offer" /></label>
            </div>

            <fieldset className="admin-choice">
              <legend>Discount</legend>
              <div className="admin-segmented" role="radiogroup" aria-label="Discount type">
                <label><input type="radio" name="couponType" checked={draft.type === "PERCENT"} onChange={() => update("type", "PERCENT")} /><span>Percentage</span></label>
                <label><input type="radio" name="couponType" checked={draft.type === "FIXED"} onChange={() => update("type", "FIXED")} /><span>Fixed amount</span></label>
              </div>
              {draft.type === "PERCENT" ? (
                <div className="admin-field-grid admin-field-grid--3">
                  <label className="admin-field"><span>Percentage off *</span><input type="number" min={1} max={100} step={1} value={draft.percentOff} onChange={(event) => update("percentOff", event.target.value)} required /></label>
                  <label className="admin-field"><span>Max discount (USD)</span><input type="number" min={1} step="0.01" value={draft.maxDiscountUsd} onChange={(event) => update("maxDiscountUsd", event.target.value)} placeholder="No cap" /></label>
                  <label className="admin-field"><span>Max discount (BDT)</span><input type="number" min={1} step="0.01" value={draft.maxDiscountBdt} onChange={(event) => update("maxDiscountBdt", event.target.value)} placeholder="No cap" /></label>
                </div>
              ) : (
                <div className="admin-field-grid">
                  <label className="admin-field"><span>Amount off (USD) *</span><input type="number" min={1} step="0.01" value={draft.amountOffUsd} onChange={(event) => update("amountOffUsd", event.target.value)} required /></label>
                  <label className="admin-field"><span>Amount off (BDT) *</span><input type="number" min={1} step="0.01" value={draft.amountOffBdt} onChange={(event) => update("amountOffBdt", event.target.value)} required /></label>
                </div>
              )}
            </fieldset>

            <fieldset className="admin-choice">
              <legend>Applies to</legend>
              <div className="admin-segmented" role="radiogroup" aria-label="Applies to">
                <label><input type="radio" name="couponScope" checked={draft.scope === "ORDER"} onChange={() => update("scope", "ORDER")} /><span>Whole order</span></label>
                <label><input type="radio" name="couponScope" checked={draft.scope === "PRODUCT"} onChange={() => update("scope", "PRODUCT")} /><span>One car</span></label>
              </div>
              {draft.scope === "PRODUCT" && (
                <>
                  <SearchField value={productSearch} onChange={setProductSearch} placeholder="Search cars…" />
                  <label className="admin-field"><span>Car *</span>
                    <AdminSelect value={draft.productId} onChange={(event) => { const product = products?.items.find((item) => item.id === event.target.value); setDraft((current) => current && { ...current, productId: event.target.value, productName: product?.name ?? current.productName }); }} required>
                      <option value="">Select a car</option>
                      {draft.productId && !products?.items.some((item) => item.id === draft.productId) && <option value={draft.productId}>{draft.productName}</option>}
                      {products?.items.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatMoney(product.price.USD, "USD")}</option>)}
                    </AdminSelect>
                    <small>Only this car's price is discounted, and only when it's in the order.</small>
                  </label>
                </>
              )}
            </fieldset>

            <div className="admin-field-grid">
              <label className="admin-field"><span>Minimum order (USD)</span><input type="number" min={1} step="0.01" value={draft.minOrderUsd} onChange={(event) => update("minOrderUsd", event.target.value)} placeholder="None" /></label>
              <label className="admin-field"><span>Minimum order (BDT)</span><input type="number" min={1} step="0.01" value={draft.minOrderBdt} onChange={(event) => update("minOrderBdt", event.target.value)} placeholder="None" /></label>
              <label className="admin-field"><span>Valid from</span><input type="datetime-local" value={draft.startsAt} onChange={(event) => update("startsAt", event.target.value)} /></label>
              <label className="admin-field"><span>Valid until *</span><input type="datetime-local" value={draft.endsAt} onChange={(event) => update("endsAt", event.target.value)} required /></label>
              <label className="admin-field"><span>Total uses</span><input type="number" min={1} step={1} value={draft.usageLimit} onChange={(event) => update("usageLimit", event.target.value)} placeholder="Unlimited" /></label>
              <label className="admin-field"><span>Uses per customer</span><input type="number" min={1} step={1} value={draft.perUserLimit} onChange={(event) => update("perUserLimit", event.target.value)} placeholder="Unlimited" /></label>
            </div>
            <label className="admin-check"><input type="checkbox" checked={draft.active} onChange={(event) => update("active", event.target.checked)} /><span>Active: customers can use it between the dates above</span></label>
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <div className="admin-modal__actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className="admin-button admin-button--primary" disabled={saving}><Check aria-hidden="true" />{saving ? "Saving…" : draft.id ? "Save changes" : "Create coupon"}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={removing !== null} onOpenChange={(value) => { if (!value) setRemoving(null); }} title={`Delete ${removing?.code ?? "this coupon"}?`} description="Customers can no longer use it. Orders that already used it keep their discount.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setRemoving(null)}>Keep it</button>
          <button type="button" className="admin-button admin-button--primary" onClick={confirmRemove} disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</button>
        </div></div>
      </Modal>
    </div>
  );
}
