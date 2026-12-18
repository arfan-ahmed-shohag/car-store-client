import { useState, type FormEvent } from "react";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { useSearchParams } from "react-router";
import { Check, ChevronRight, ImagePlus, Palette, Pencil, Plus, Settings2, Shapes, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminSelect } from "../../components/AdminControls";
import { Badge, EmptyState, Modal, PageHeading, SearchField } from "../../components/DashboardUi";
import { useCreateOptionMutation, useDeleteOptionMutation, useGetAdminOptionsQuery, useGetUploadSignatureMutation, useUpdateOptionMutation } from "../../../../redux/fetchers/admin/adminApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { uploadToCloudinary } from "../../../../utils/cloudinaryUpload";
import type { CatalogOption } from "../../../../types/api";
import { optionGroups } from "./optionGroups";

export default function ProductSettings() {
  const [params, setParams] = useSearchParams();
  const group = optionGroups.find((item) => item.id === params.get("group")) ?? optionGroups[0];
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState<{ item: CatalogOption | null } | null>(null);
  const [deleting, setDeleting] = useState<CatalogOption | null>(null);
  const [error, setError] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  // currentData belongs to this group only, so a failed load never shows the previous group's rows.
  const { data, currentData, isFetching, isError, refetch } = useGetAdminOptionsQuery(group.id);
  const [createOption, { isLoading: creating }] = useCreateOptionMutation();
  const [updateOption, { isLoading: updating }] = useUpdateOptionMutation();
  const [deleteOption, { isLoading: removing }] = useDeleteOptionMutation();
  const [getSignature] = useGetUploadSignatureMutation();
  const items = currentData?.items ?? [];
  const filtered = items.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()) && (status === "all" || (status === "active") === item.active));
  const active = items.filter((item) => item.active).length;

  const openEditor = (item: CatalogOption | null) => {
    setEditor({ item });
    setLogoUrl(item?.logoUrl ?? "");
    setError("");
  };

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const signature = await getSignature("brands").unwrap();
      const uploaded = await uploadToCloudinary(file, signature);
      setLogoUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : apiErrorMessage(err, "The logo could not be uploaded."));
    } finally {
      setUploading(false);
    }
  };

  const saveOption = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    if (!name) return setError("Please enter a name.");
    const body = {
      name,
      active: values.get("active") === "on",
      sortOrder: Number(values.get("sortOrder") ?? 0) || 0,
      ...(group.id === "colors" ? { color: String(values.get("color") ?? "#f57c1f") } : {}),
      ...(group.id === "brands" ? { ...(logoUrl ? { logoUrl } : {}), logoScale: Number(values.get("logoScale") ?? 1) || 1 } : {}),
    };
    try {
      if (editor?.item) await updateOption({ id: editor.item.id, body }).unwrap();
      else await createOption({ group: group.id, ...body }).unwrap();
      toast.success(`${group.singular} ${editor?.item ? "updated" : "added"}.`);
      setEditor(null);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save this option."));
    }
  };

  const toggleActive = async (item: CatalogOption) => {
    try {
      await updateOption({ id: item.id, body: { active: !item.active } }).unwrap();
      toast.success(`${item.name} ${item.active ? "hidden from new products" : "activated"}.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't update this option."));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteOption(deleting.id).unwrap();
      toast.success(`${deleting.name} was deleted.`);
      setDeleting(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "This option is in use. Deactivate it instead."));
      setDeleting(null);
    }
  };

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Build your catalog" title="Product settings" description="The options used by product forms and storefront filters.">
        <button className="admin-button admin-button--primary" type="button" onClick={() => openEditor(null)}><Plus aria-hidden="true" />Add {group.singular.toLowerCase()}</button>
      </PageHeading>
      <div className="admin-settings-layout">
        <nav className="admin-settings-nav" aria-label="Product option groups">
          {optionGroups.map((item) => (
            <button type="button" key={item.id} aria-pressed={group.id === item.id} onClick={() => { setParams({ group: item.id }); setSearch(""); setStatus("all"); }}>
              <span>{item.name}</span><span>{data?.totals[item.id] ?? ""}</span><ChevronRight aria-hidden="true" />
            </button>
          ))}
        </nav>
        <section className="admin-panel admin-settings-panel" aria-labelledby="admin-option-group-title">
          <div className="admin-panel__heading">
            <div><h3 id="admin-option-group-title">{group.name}</h3><p>{group.description}</p></div>
            <span className="admin-settings-icon">{group.id === "colors" ? <Palette aria-hidden="true" /> : group.id === "brands" ? <Shapes aria-hidden="true" /> : <Settings2 aria-hidden="true" />}</span>
          </div>
          <div className="admin-settings-summary"><span><strong>{items.length}</strong> total options</span><span><span className="admin-live-dot" /><strong>{active}</strong> active</span></div>
          <div className="admin-table-toolbar">
            <SearchField value={search} onChange={setSearch} placeholder={`Search ${group.name.toLowerCase()}…`} />
            <label className="admin-select"><span className="sr-only">Option status</span><AdminSelect value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></AdminSelect></label>
          </div>
          {isFetching && !currentData ? <TableSkeleton rows={5} label="Loading options…" columns={["Name", ...(group.id === "colors" ? ["Colour code"] : []), ...(group.id === "brands" ? ["Logo"] : []), "Status", "Used by", { label: "Actions", right: true }]} /> : isError ? (
            <EmptyState title="We couldn't load these options" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
          ) : filtered.length ? (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead><tr><th>Name</th>{group.id === "colors" && <th>Colour code</th>}{group.id === "brands" && <th>Logo</th>}<th>Status</th><th>Used by</th><th className="admin-table__right">Actions</th></tr></thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td><div className="admin-option-name">{item.color && <span className="admin-color-dot" style={{ background: item.color }} />}<strong>{item.name}</strong></div><span className="admin-cell-note">{item.slug}</span></td>
                      {group.id === "colors" && <td><code>{item.color}</code></td>}
                      {group.id === "brands" && <td>{item.logoUrl ? <img src={item.logoUrl} alt={`${item.name} logo`} style={{ height: 28, width: "auto" }} /> : <span className="admin-cell-note">No logo</span>}</td>}
                      <td><Badge tone={item.active ? "active" : "pending"}>{item.active ? "Active" : "Inactive"}</Badge></td>
                      <td><span className="admin-cell-note">{item.usageCount ? `${item.usageCount} ${item.usageCount === 1 ? "listing" : "listings"}` : "Not used yet"}</span></td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-icon-button" aria-label={`Edit ${item.name}`} onClick={() => openEditor(item)}><Pencil aria-hidden="true" /></button>
                          <button type="button" className="admin-switch" role="switch" aria-checked={item.active} aria-label={`${item.active ? "Deactivate" : "Activate"} ${item.name}`} onClick={() => toggleActive(item)}><span /></button>
                          {!item.usageCount && <button type="button" className="admin-icon-button" aria-label={`Delete ${item.name}`} onClick={() => setDeleting(item)}><Trash2 aria-hidden="true" /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState description="Try another search, or add an option to this group." />}
          <div className="admin-panel__footer"><p>Active options appear in the product form and storefront filters. Inactive options stay on existing listings but can't be picked for new ones. Options in use can't be deleted.</p></div>
        </section>
      </div>

      <Modal open={editor !== null} onOpenChange={(open) => { if (!open) setEditor(null); }} title={`${editor?.item ? "Edit" : "Add"} ${group.singular.toLowerCase()}`} description={`Manage the ${group.singular.toLowerCase()} used in your catalog.`}>
        {editor && (
          <form className="admin-modal__body admin-form" key={editor.item?.id ?? "new"} onSubmit={saveOption}>
            <label className="admin-field"><span>{group.singular} name *</span><input name="name" defaultValue={editor.item?.name ?? ""} placeholder={`Enter ${group.singular.toLowerCase()} name`} required maxLength={80} /></label>
            {group.id === "colors" && <label className="admin-field"><span>Colour swatch</span><input className="admin-color-input" type="color" name="color" defaultValue={editor.item?.color ?? "#f57c1f"} /></label>}
            {group.id === "brands" && (
              <>
                <div className="admin-field">
                  <span>Logo (shown on the home page)</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {logoUrl && <img src={logoUrl} alt="Brand logo preview" style={{ height: 40, width: "auto" }} />}
                    <label className="admin-button admin-button--secondary" style={{ cursor: "pointer" }}>
                      <ImagePlus aria-hidden="true" />{uploading ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
                      <input type="file" className="sr-only" accept="image/png,image/webp,image/jpeg,image/avif" onChange={(event) => uploadLogo(event.target.files?.[0])} disabled={uploading} />
                    </label>
                  </div>
                </div>
                <label className="admin-field"><span>Logo scale</span><input type="number" name="logoScale" min={0.2} max={3} step={0.01} defaultValue={editor.item?.logoScale ?? 1} /><small>Adjusts how large the logo looks next to other brands.</small></label>
              </>
            )}
            <label className="admin-field"><span>Sort order</span><input type="number" name="sortOrder" min={0} max={10000} defaultValue={editor.item?.sortOrder ?? 0} /><small>Lower numbers appear first.</small></label>
            <label className="admin-check"><input type="checkbox" name="active" defaultChecked={editor.item?.active ?? true} /><span>Active and available for new products</span></label>
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            <div className="admin-modal__actions">
              <button className="admin-button admin-button--secondary" type="button" onClick={() => setEditor(null)}>Cancel</button>
              <button className="admin-button admin-button--primary" type="submit" disabled={creating || updating || uploading}><Check aria-hidden="true" />{editor.item ? "Save changes" : "Add option"}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }} title={`Delete ${deleting?.name ?? ""}?`} description="This option isn't used by any product, so it can be removed.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeleting(null)}>Keep it</button>
          <button type="button" className="admin-button admin-button--primary" onClick={remove} disabled={removing}>{removing ? "Deleting…" : "Delete"}</button>
        </div></div>
      </Modal>
    </div>
  );
}
