import { useState, type FormEvent } from "react";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, EmptyState, Modal } from "../../components/DashboardUi";
import ImageUploadField from "../../components/ImageUploadField";
import {
  useDeleteHeroSlideMutation, useDeletePromotionMutation, useGetHeroSlidesQuery, useGetPromotionsQuery,
  useSaveHeroSlideMutation, useSavePromotionMutation, type PromotionInput, type SlideInput,
} from "../../../../redux/fetchers/admin/contentApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";

/** Fields shared by hero slides and promotions, plus the extras each one has. */
interface BannerDraft {
  id?: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  href: string;
  sortOrder: number;
  active: boolean;
  subtitle: string;
  detail: string;
  eyebrow: string;
}

type Nullable<T> = { [Key in keyof T]?: T[Key] | null };
type BannerItem = Nullable<Omit<BannerDraft, "id" | "title" | "imageUrl" | "sortOrder" | "active">> & { id: string; title: string; imageUrl: string; sortOrder: number; active: boolean };

const INTERNAL_HREF = /^\/[A-Za-z0-9\-._~/?=&%]*$/;
const blank = (sortOrder: number): BannerDraft => ({ title: "", description: "", imageUrl: "", imageAlt: "", buttonLabel: "", href: "/products", sortOrder, active: true, subtitle: "", detail: "", eyebrow: "" });

function BannerManager({ kind, items, isLoading, isError, refetch, save, remove, saving }: {
  kind: "slide" | "promotion";
  items: BannerItem[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  save: (draft: BannerDraft) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<BannerDraft | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const noun = kind === "slide" ? "hero slide" : "promotion";
  const update = <Key extends keyof BannerDraft>(key: Key, value: BannerDraft[Key]) => setDraft((current) => (current ? { ...current, [key]: value } : current));

  const open = (item?: BannerItem) => {
    setError("");
    if (!item) return setDraft(blank(items.length));
    const text = (value: string | null | undefined) => value ?? "";
    setDraft({
      id: item.id, title: item.title, imageUrl: item.imageUrl, sortOrder: item.sortOrder, active: item.active,
      description: text(item.description), imageAlt: text(item.imageAlt), buttonLabel: text(item.buttonLabel), href: text(item.href),
      subtitle: text(item.subtitle), detail: text(item.detail), eyebrow: text(item.eyebrow),
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length < 2) return setError("Enter a title.");
    if (!draft.imageUrl) return setError("Upload an image.");
    if (draft.href && !INTERNAL_HREF.test(draft.href)) return setError("The link must be a storefront path such as /products or /contact.");
    try {
      await save(draft);
      toast.success(`${noun[0].toUpperCase()}${noun.slice(1)} saved.`);
      setDraft(null);
    } catch (err) {
      setError(apiErrorMessage(err, `We couldn't save this ${noun}.`));
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    try {
      await remove(deletingId);
      toast.success(`The ${noun} was deleted.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, `We couldn't delete this ${noun}.`));
    }
    setDeletingId(null);
  };

  return (
    <>
      <div className="admin-table-toolbar">
        <p className="admin-form-note">{kind === "slide" ? "Slides rotate at the top of the home page, lowest order first." : "Promotions appear as large banners on the home page."}</p>
        <button type="button" className="admin-button admin-button--primary" onClick={() => open()}><Plus aria-hidden="true" />Add {noun}</button>
      </div>
      {isLoading ? <TableSkeleton rows={3} lead="media" columns={[kind === "slide" ? "Slide" : "Promotion", "Link", "Order", "Status", { label: "Actions", right: true }]} /> : isError ? (
        <EmptyState title="We couldn't load this content" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={refetch}>Try again</button></EmptyState>
      ) : items.length ? (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead><tr><th>{kind === "slide" ? "Slide" : "Promotion"}</th><th>Link</th><th>Order</th><th>Status</th><th className="admin-table__right">Actions</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td><div className="admin-product-cell"><img src={item.imageUrl} alt="" /><div><strong style={{ whiteSpace: "pre-line" }}>{item.title}</strong><span className="admin-cell-note">{kind === "slide" ? item.subtitle : item.eyebrow}</span></div></div></td>
                  <td><code>{item.href}</code></td>
                  <td>{item.sortOrder}</td>
                  <td><Badge tone={item.active ? "active" : "pending"}>{item.active ? "Visible" : "Hidden"}</Badge></td>
                  <td><div className="admin-row-actions">
                    <button type="button" className="admin-icon-button" aria-label={`Edit ${item.title}`} onClick={() => open(item)}><Pencil aria-hidden="true" /></button>
                    <button type="button" className="admin-icon-button" aria-label={`Delete ${item.title}`} onClick={() => setDeletingId(item.id)}><Trash2 aria-hidden="true" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title={`No ${noun}s yet`} description={`Add a ${noun} to show it on the home page.`} />}

      <Modal open={draft !== null} onOpenChange={(value) => { if (!value) setDraft(null); }} title={`${draft?.id ? "Edit" : "Add"} ${noun}`} description="Changes appear on the home page right away.">
        {draft && (
          <form className="admin-modal__body admin-form" onSubmit={submit}>
            {kind === "promotion" && <label className="admin-field"><span>Eyebrow</span><input value={draft.eyebrow} onChange={(event) => update("eyebrow", event.target.value)} placeholder="e.g. Selected car deals" maxLength={80} /></label>}
            <label className="admin-field"><span>Title *</span><textarea rows={2} value={draft.title} onChange={(event) => update("title", event.target.value)} maxLength={120} required /><small>Line breaks are kept.</small></label>
            {kind === "slide" && <label className="admin-field"><span>Subtitle</span><input value={draft.subtitle} onChange={(event) => update("subtitle", event.target.value)} maxLength={120} /></label>}
            <label className="admin-field"><span>Description</span><textarea rows={2} value={draft.description} onChange={(event) => update("description", event.target.value)} maxLength={240} /></label>
            {kind === "slide" && <label className="admin-field"><span>Detail line</span><input value={draft.detail} onChange={(event) => update("detail", event.target.value)} maxLength={240} /></label>}
            <ImageUploadField label="Image" value={draft.imageUrl} onChange={(url) => update("imageUrl", url)} required />
            <label className="admin-field"><span>Image description</span><input value={draft.imageAlt} onChange={(event) => update("imageAlt", event.target.value)} placeholder="Describe the image for screen readers" maxLength={200} /></label>
            <div className="admin-field-grid">
              <label className="admin-field"><span>Button label</span><input value={draft.buttonLabel} onChange={(event) => update("buttonLabel", event.target.value)} placeholder="e.g. Shop now" maxLength={40} /></label>
              <label className="admin-field"><span>Button link</span><input value={draft.href} onChange={(event) => update("href", event.target.value)} placeholder="/products" maxLength={300} /></label>
              <label className="admin-field"><span>Order</span><input type="number" min={0} max={1000} value={draft.sortOrder} onChange={(event) => update("sortOrder", Math.max(0, Math.floor(Number(event.target.value) || 0)))} /></label>
            </div>
            <label className="admin-check"><input type="checkbox" checked={draft.active} onChange={(event) => update("active", event.target.checked)} /><span>Show on the home page</span></label>
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <div className="admin-modal__actions">
              <button type="button" className="admin-button admin-button--secondary" onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className="admin-button admin-button--primary" disabled={saving}><Check aria-hidden="true" />{saving ? "Saving…" : "Save"}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={deletingId !== null} onOpenChange={(value) => { if (!value) setDeletingId(null); }} title={`Delete this ${noun}?`} description="It's removed from the home page. This can't be undone.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeletingId(null)}>Keep it</button>
          <button type="button" className="admin-button admin-button--primary" onClick={confirmDelete}>Delete</button>
        </div></div>
      </Modal>
    </>
  );
}

const optional = (value: string) => value.trim() || undefined;
const common = (draft: BannerDraft) => ({
  title: draft.title.trim(),
  description: optional(draft.description),
  imageUrl: draft.imageUrl,
  imageAlt: optional(draft.imageAlt),
  buttonLabel: optional(draft.buttonLabel),
  href: optional(draft.href),
  sortOrder: draft.sortOrder,
  active: draft.active,
});

export function HeroSlidesPanel() {
  const { data = [], isLoading, isError, refetch } = useGetHeroSlidesQuery();
  const [saveSlide, { isLoading: saving }] = useSaveHeroSlideMutation();
  const [deleteSlide] = useDeleteHeroSlideMutation();
  return (
    <BannerManager kind="slide" items={data} isLoading={isLoading} isError={isError} refetch={refetch} saving={saving}
      save={(draft) => saveSlide({ id: draft.id, body: { ...common(draft), subtitle: optional(draft.subtitle), detail: optional(draft.detail) } as SlideInput }).unwrap()}
      remove={(id) => deleteSlide(id).unwrap()} />
  );
}

export function PromotionsPanel() {
  const { data = [], isLoading, isError, refetch } = useGetPromotionsQuery();
  const [savePromotion, { isLoading: saving }] = useSavePromotionMutation();
  const [deletePromotion] = useDeletePromotionMutation();
  return (
    <BannerManager kind="promotion" items={data} isLoading={isLoading} isError={isError} refetch={refetch} saving={saving}
      save={(draft) => savePromotion({ id: draft.id, body: { ...common(draft), eyebrow: optional(draft.eyebrow) } as PromotionInput }).unwrap()}
      remove={(id) => deletePromotion(id).unwrap()} />
  );
}
