import { useState, type FormEvent } from "react";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminSelect } from "../../components/AdminControls";
import { Badge, EmptyState, Modal, SearchField } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";
import { useDebouncedValue } from "../../components/useDebouncedValue";
import { useGetAdminProductsQuery } from "../../../../redux/fetchers/admin/adminApi";
import { useDeleteDealMutation, useGetDealsQuery, useSaveDealMutation, type AdminDeal } from "../../../../redux/fetchers/admin/contentApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { formatMoney } from "../../../../redux/fetchers/currency/currencySlice";

interface DealDraft { id?: string; productId: string; productName: string; priceUsd: string; priceBdt: string; startsAt: string; endsAt: string; active: boolean }

/** ISO date → value for <input type="datetime-local"> in the admin's own time zone. */
const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const inDays = (days: number) => toLocalInput(new Date(Date.now() + days * 86400000).toISOString());

function dealState(deal: AdminDeal) {
  const now = Date.now();
  if (!deal.active) return { label: "Paused", tone: "pending" };
  if (new Date(deal.endsAt).getTime() < now) return { label: "Ended", tone: "expired" };
  if (new Date(deal.startsAt).getTime() > now) return { label: "Scheduled", tone: "processing" };
  return { label: "Live", tone: "active" };
}

export default function DealsPanel() {
  const { data: deals = [], isLoading, isError, refetch } = useGetDealsQuery();
  const [saveDeal, { isLoading: saving }] = useSaveDealMutation();
  const [deleteDeal] = useDeleteDealMutation();
  const [draft, setDraft] = useState<DealDraft | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const debouncedSearch = useDebouncedValue(productSearch.trim());
  const { data: products } = useGetAdminProductsQuery({ limit: 20, status: "PUBLISHED", search: debouncedSearch || undefined }, { skip: draft === null });
  const update = <Key extends keyof DealDraft>(key: Key, value: DealDraft[Key]) => setDraft((current) => (current ? { ...current, [key]: value } : current));
  const selectedProduct = products?.items.find((product) => product.id === draft?.productId);

  const open = (deal?: AdminDeal) => {
    setError("");
    setProductSearch("");
    setDraft(deal
      ? { id: deal.id, productId: deal.productId, productName: deal.product.name, priceUsd: String(deal.priceUsd), priceBdt: String(deal.priceBdt), startsAt: toLocalInput(deal.startsAt), endsAt: toLocalInput(deal.endsAt), active: deal.active }
      : { productId: "", productName: "", priceUsd: "", priceBdt: "", startsAt: inDays(0), endsAt: inDays(14), active: true });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    const priceUsd = Number(draft.priceUsd);
    const priceBdt = Number(draft.priceBdt);
    if (!draft.productId) return setError("Choose a product.");
    if (!(priceUsd >= 1) || !(priceBdt >= 1)) return setError("Enter the deal price in USD and BDT.");
    if (selectedProduct && (priceUsd >= selectedProduct.price.USD || priceBdt >= selectedProduct.price.BDT)) return setError("The deal price should be lower than the regular price.");
    if (!draft.endsAt || new Date(draft.endsAt) <= new Date(draft.startsAt || Date.now())) return setError("The end date must be after the start date.");
    try {
      await saveDeal({
        id: draft.id,
        body: { productId: draft.productId, priceUsd, priceBdt, ...(draft.startsAt ? { startsAt: new Date(draft.startsAt).toISOString() } : {}), endsAt: new Date(draft.endsAt).toISOString(), active: draft.active },
      }).unwrap();
      toast.success("Deal saved.");
      setDraft(null);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save this deal."));
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteDeal(deletingId).unwrap();
      toast.success("The deal was deleted.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't delete this deal."));
    }
    setDeletingId(null);
  };

  return (
    <>
      <div className="admin-table-toolbar">
        <p className="admin-form-note">The live deal with the nearest end date is featured on the home page with a countdown, and its price is used at checkout.</p>
        <button type="button" className="admin-button admin-button--primary" onClick={() => open()}><Plus aria-hidden="true" />Add deal</button>
      </div>
      {isLoading ? <TableSkeleton rows={3} lead="media" label="Loading deals…" columns={["Product", "Deal price", "Regular price", "Runs", "Status", { label: "Actions", right: true }]} /> : isError ? (
        <EmptyState title="We couldn't load deals" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
      ) : deals.length ? (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead><tr><th>Product</th><th>Deal price</th><th>Regular price</th><th>Runs</th><th>Status</th><th className="admin-table__right">Actions</th></tr></thead>
            <tbody>
              {deals.map((deal) => {
                const state = dealState(deal);
                return (
                  <tr key={deal.id}>
                    <td><strong>{deal.product.name}</strong></td>
                    <td className="admin-table__amount">{formatMoney(deal.priceUsd, "USD")}<span className="admin-cell-note">{formatMoney(deal.priceBdt, "BDT")}</span></td>
                    <td>{formatMoney(deal.product.priceUsd, "USD")}<span className="admin-cell-note">{formatMoney(deal.product.priceBdt, "BDT")}</span></td>
                    <td>{formatDate(deal.startsAt)} – {formatDate(deal.endsAt)}</td>
                    <td><Badge tone={state.tone}>{state.label}</Badge></td>
                    <td><div className="admin-row-actions">
                      <button type="button" className="admin-icon-button" aria-label={`Edit deal for ${deal.product.name}`} onClick={() => open(deal)}><Pencil aria-hidden="true" /></button>
                      <button type="button" className="admin-icon-button" aria-label={`Delete deal for ${deal.product.name}`} onClick={() => setDeletingId(deal.id)}><Trash2 aria-hidden="true" /></button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title="No deals yet" description="Add a limited-time price for a car to feature it on the home page." />}

      <Modal open={draft !== null} onOpenChange={(value) => { if (!value) setDraft(null); }} title={draft?.id ? "Edit deal" : "Add a deal"} description="A limited-time price for one car.">
        {draft && (
          <form className="admin-modal__body admin-form" onSubmit={submit}>
            {draft.id ? (
              <div className="admin-field"><span>Product</span><strong>{draft.productName}</strong></div>
            ) : (
              <>
                <SearchField value={productSearch} onChange={setProductSearch} placeholder="Search published products…" />
                <label className="admin-field"><span>Product *</span>
                  <AdminSelect value={draft.productId} onChange={(event) => update("productId", event.target.value)} required>
                    <option value="">Select product</option>
                    {products?.items.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatMoney(product.price.USD, "USD")}</option>)}
                  </AdminSelect>
                </label>
              </>
            )}
            {selectedProduct && <p className="admin-form-note">Regular price: {formatMoney(selectedProduct.price.USD, "USD")} · {formatMoney(selectedProduct.price.BDT, "BDT")}</p>}
            <div className="admin-field-grid">
              <label className="admin-field"><span>Deal price (USD) *</span><input type="number" min={1} step="0.01" value={draft.priceUsd} onChange={(event) => update("priceUsd", event.target.value)} required /></label>
              <label className="admin-field"><span>Deal price (BDT) *</span><input type="number" min={1} step="0.01" value={draft.priceBdt} onChange={(event) => update("priceBdt", event.target.value)} required /></label>
              <label className="admin-field"><span>Starts</span><input type="datetime-local" value={draft.startsAt} onChange={(event) => update("startsAt", event.target.value)} /></label>
              <label className="admin-field"><span>Ends *</span><input type="datetime-local" value={draft.endsAt} onChange={(event) => update("endsAt", event.target.value)} required /></label>
            </div>
            <label className="admin-check"><input type="checkbox" checked={draft.active} onChange={(event) => update("active", event.target.checked)} /><span>Active</span></label>
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <div className="admin-modal__actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className="admin-button admin-button--primary" disabled={saving}><Check aria-hidden="true" />{saving ? "Saving…" : "Save deal"}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={deletingId !== null} onOpenChange={(value) => { if (!value) setDeletingId(null); }} title="Delete this deal?" description="The car goes back to its regular price. Orders already placed keep the price they paid.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeletingId(null)}>Keep it</button>
          <button type="button" className="admin-button admin-button--primary" onClick={confirmDelete}>Delete</button>
        </div></div>
      </Modal>
    </>
  );
}
