import { AdminSelect } from "./AdminControls";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Check, ChevronRight, Palette, Pencil, Plus, Settings2, Shapes } from "lucide-react";
import { AdminBadge, AdminEmpty, AdminModal, AdminPageHeading, AdminSearch } from "./AdminUi";
import { useAdminDemo } from "./adminDemoContext";
import { optionGroups, type CatalogOption } from "./adminDemoData";

export default function ProductSettings() {
  const { options, setOptions, products } = useAdminDemo();
  const [params, setParams] = useSearchParams();
  const group = optionGroups.find((item) => item.id === params.get("group")) ?? optionGroups[0];
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editor, setEditor] = useState<{ item: CatalogOption | null } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const filtered = options[group.id].filter((item) => item.name.toLowerCase().includes(search.toLowerCase()) && (status === "all" || (status === "active") === item.active));
  const active = options[group.id].filter((item) => item.active).length;

  const usedByProduct = (id: string) => products.some((product) => [product.brandId, product.categoryId, product.bodyTypeId, product.fuelTypeId, product.transmissionId, product.conditionId, product.warrantyId, product.availabilityId, ...product.colorIds, ...product.featureIds].includes(id));
  const saveOption = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    if (!name) { setError("Please enter a name."); return; }
    if (options[group.id].some((item) => item.id !== editor?.item?.id && item.name.toLowerCase() === name.toLowerCase())) { setError("This option already exists."); return; }
    const item: CatalogOption = { id: editor?.item?.id ?? `demo-${crypto.randomUUID()}`, name, active: values.get("active") === "on", ...(group.id === "colors" ? { color: String(values.get("color") ?? "#f57c1f") } : {}) };
    setOptions((current) => ({ ...current, [group.id]: editor?.item ? current[group.id].map((entry) => entry.id === item.id ? item : entry) : [...current[group.id], item] }));
    setNotice(`${group.singular} ${editor?.item ? "updated" : "added"} in this preview.`); setEditor(null);
  };

  return <div className="admin-workspace">
    <AdminPageHeading eyebrow="Build your catalog" title="Product settings" description="Keep the options for your products organized in one place."><button className="admin-button admin-button--primary" type="button" onClick={() => { setEditor({ item: null }); setError(""); }}><Plus aria-hidden="true" />Add {group.singular.toLowerCase()}</button></AdminPageHeading>
    <div className="admin-settings-layout"><nav className="admin-settings-nav" aria-label="Product option groups">{optionGroups.map((item) => <button type="button" key={item.id} aria-pressed={group.id === item.id} onClick={() => { setParams({ group: item.id }); setSearch(""); setStatus("all"); setNotice(""); }}><span>{item.name}</span><span>{options[item.id].length}</span><ChevronRight aria-hidden="true" /></button>)}</nav>
      <section className="admin-panel admin-settings-panel" aria-labelledby="admin-option-group-title"><div className="admin-panel__heading"><div><h3 id="admin-option-group-title">{group.name}</h3><p>{group.description}</p></div><span className="admin-settings-icon">{group.id === "colors" ? <Palette aria-hidden="true" /> : group.id === "brands" ? <Shapes aria-hidden="true" /> : <Settings2 aria-hidden="true" />}</span></div><div className="admin-settings-summary"><span><strong>{options[group.id].length}</strong> total options</span><span><span className="admin-live-dot" /><strong>{active}</strong> active</span></div>
        <div className="admin-table-toolbar"><AdminSearch value={search} onChange={setSearch} placeholder={`Search ${group.name.toLowerCase()}…`} /><label className="admin-select"><span className="sr-only">Option status</span><AdminSelect value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></AdminSelect></label></div>
        {notice && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" />{notice}</p>}
        {filtered.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Name</th>{group.id === "colors" && <th>Color code</th>}<th>Status</th><th>Usage</th><th className="admin-table__right">Actions</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><div className="admin-option-name">{item.color && <span className="admin-color-dot" style={{ background: item.color }} />}<strong>{item.name}</strong></div></td>{group.id === "colors" && <td><code>{item.color}</code></td>}<td><AdminBadge>{item.active ? "Active" : "Inactive"}</AdminBadge></td><td><span className="admin-cell-note">{usedByProduct(item.id) ? "In use" : "Ready to use"}</span></td><td><div className="admin-row-actions"><button type="button" className="admin-icon-button" aria-label={`Edit ${item.name}`} onClick={() => { setEditor({ item }); setError(""); }}><Pencil aria-hidden="true" /></button><button type="button" className="admin-switch" role="switch" aria-checked={item.active} aria-label={`${item.active ? "Deactivate" : "Activate"} ${item.name}`} onClick={() => { setOptions((current) => ({ ...current, [group.id]: current[group.id].map((entry) => entry.id === item.id ? { ...entry, active: !entry.active } : entry) })); setNotice(`${item.name} ${item.active ? "deactivated" : "activated"} in this preview.`); }}><span /></button></div></td></tr>)}</tbody></table></div> : <AdminEmpty description="Try another search, or add an option to this group." />}
        <div className="admin-panel__footer"><p>Active options appear in the product form. Inactive options remain on existing listings and are hidden from new selections.</p></div>
      </section></div>
    <p className="admin-preview-note">Changes stay in this preview session. Refreshing restores the sample options.</p>
    <AdminModal open={editor !== null} onOpenChange={(open) => { if (!open) setEditor(null); }} title={`${editor?.item ? "Edit" : "Add"} ${group.singular.toLowerCase()}`} description={`Manage the ${group.singular.toLowerCase()} used in your catalog.`}>
      {editor && <form className="admin-modal__body admin-form" key={editor.item?.id ?? "new"} onSubmit={saveOption}><label className="admin-field"><span>{group.singular} name <span aria-hidden="true">*</span></span><input name="name" defaultValue={editor.item?.name ?? ""} placeholder={`Enter ${group.singular.toLowerCase()} name`} required maxLength={80} /></label>
        {group.id === "colors" && <label className="admin-field"><span>Color swatch</span><input className="admin-color-input" type="color" name="color" defaultValue={editor.item?.color ?? "#f57c1f"} /></label>}
        <label className="admin-check"><input type="checkbox" name="active" defaultChecked={editor.item?.active ?? true} /><span>Active and available for new products</span></label>
        {error && <p className="admin-form-error" role="alert">{error}</p>}<div className="admin-modal__actions"><button className="admin-button admin-button--secondary" type="button" onClick={() => setEditor(null)}>Cancel</button><button className="admin-button admin-button--primary" type="submit"><Check aria-hidden="true" />{editor.item ? "Save changes" : "Add option"}</button></div>
      </form>}
    </AdminModal>
  </div>;
}
