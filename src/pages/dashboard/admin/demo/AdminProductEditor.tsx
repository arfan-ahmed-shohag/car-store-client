import { AdminSelect, AdminNumberInput } from "../../components/AdminControls";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Check, ImagePlus, Plus, Save, Settings2, X } from "lucide-react";
import { AdminEmpty, AdminPageHeading } from "./AdminUi";
import { useAdminDemo } from "./adminDemoContext";
import type { DemoProduct, OptionGroupId } from "./adminDemoData";

const selectFields = [
  { key: "categoryId", group: "categories", label: "Category" },
  { key: "bodyTypeId", group: "bodyTypes", label: "Body type" },
  { key: "fuelTypeId", group: "fuelTypes", label: "Fuel type" },
  { key: "transmissionId", group: "transmissions", label: "Transmission" },
  { key: "conditionId", group: "conditions", label: "Condition" },
  { key: "warrantyId", group: "warranties", label: "Warranty type" },
  { key: "availabilityId", group: "availability", label: "Availability" },
] as const;

function ProductForm({ product }: { product?: DemoProduct }) {
  const { options, products, setProducts } = useAdminDemo();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<DemoProduct>(() => product ?? {
    id: `demo-car-${crypto.randomUUID()}`, name: "", sku: "", brandId: "", model: "", categoryId: "", bodyTypeId: "", fuelTypeId: "", transmissionId: "", conditionId: "", warrantyId: "", availabilityId: "", colorIds: [], featureIds: [], price: 0, stock: 0, year: 2026, mileage: 0, engineSize: "", shortDescription: "", description: "", images: [], status: "Draft",
  });
  const [error, setError] = useState("");
  const [imageLoading, setImageLoading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const update = <Key extends keyof DemoProduct>(key: Key, value: DemoProduct[Key]) => setDraft((current) => ({ ...current, [key]: value }));
  const choices = (group: OptionGroupId, selected: string) => options[group].filter((item) => item.active || item.id === selected);
  const uploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) { setError("Choose JPG, PNG or WebP images up to 5 MB each."); return; }
    if (draft.images.length + files.length > 8) { setError("You can add up to 8 images in this preview."); return; }
    setImageLoading(true); setError("");
    try {
      const images = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); })));
      setDraft((current) => ({ ...current, images: [...current.images, ...images] }));
    } catch { setError("An image could not be read. Please try again."); }
    finally { setImageLoading(false); event.target.value = ""; }
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.brandId || !draft.model.trim() || !draft.categoryId || draft.price <= 0) { setError("Enter a product name, brand, model, category and valid price."); return; }
    if (draft.images.length === 0) { setError("Please add at least one product image."); return; }
    if (draft.sku && products.some((item) => item.id !== draft.id && item.sku.toLowerCase() === draft.sku.trim().toLowerCase())) { setError("This SKU is already in use. Choose a unique SKU."); return; }
    const record = { ...draft, name: draft.name.trim(), model: draft.model.trim(), sku: draft.sku.trim() || `AS-${String(products.length + 101).padStart(4, "0")}` };
    setProducts((current) => product ? current.map((item) => item.id === record.id ? record : item) : [record, ...current]);
    navigate("/admin/get-all-products");
  };

  return <div className="admin-workspace"><AdminPageHeading eyebrow="Build your next listing" title={product ? "Edit product" : "Add a product"} description="Bring the details, images and options for your car together."><Link className="admin-button admin-button--secondary" to="/admin/get-all-products"><ArrowLeft aria-hidden="true" />Back to products</Link></AdminPageHeading>
    <form className="admin-form admin-product-form" onSubmit={save}>
      <div className="admin-product-form__main">
        <section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Product information</h3><p>The essentials buyers want to know.</p></div></div><div className="admin-form-panel__body"><label className="admin-field"><span>Product name *</span><input value={draft.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Toyota Camry Hybrid" required /></label><div className="admin-field-grid"><label className="admin-field"><span>Brand *</span><AdminSelect value={draft.brandId} onChange={(event) => update("brandId", event.target.value)} required><option value="">Select brand</option>{choices("brands", draft.brandId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</AdminSelect></label><label className="admin-field"><span>Model *</span><input type="text" name="model" value={draft.model} onChange={(event) => update("model", event.target.value)} placeholder="e.g. Corolla, X5, Model S" maxLength={100} required /></label></div><label className="admin-field"><span>Short description</span><textarea rows={2} value={draft.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} placeholder="A quick introduction to this car…" maxLength={240} /><small>{draft.shortDescription.length}/240 characters</small></label><label className="admin-field"><span>Full description</span><textarea rows={5} value={draft.description} onChange={(event) => update("description", event.target.value)} placeholder="Share more about the vehicle, its comfort and its features…" /></label></div></section>
        <section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Product images</h3><p>The first image will be the cover for this listing.</p></div><span className="admin-count">{draft.images.length}/8</span></div><div className="admin-form-panel__body"><input ref={fileInput} type="file" className="sr-only" aria-label="Choose product images" multiple accept="image/jpeg,image/png,image/webp" onChange={uploadImages} /><button type="button" className="admin-upload" disabled={imageLoading} onClick={() => fileInput.current?.click()}><span><ImagePlus aria-hidden="true" /></span><strong>{imageLoading ? "Reading images…" : "Click to add product images"}</strong><span>JPG, PNG or WebP · Up to 5 MB each</span></button>{draft.images.length > 0 && <div className="admin-image-previews">{draft.images.map((image, index) => <div key={`${image.slice(-32)}-${index}`}><img src={image} alt={`Product preview ${index + 1}`} />{index === 0 && <span>Cover</span>}<button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => update("images", draft.images.filter((_, itemIndex) => itemIndex !== index))}><X aria-hidden="true" /></button></div>)}</div>}</div></section>
        <section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Vehicle specifications</h3><p>A closer look at the details.</p></div></div><div className="admin-form-panel__body admin-field-grid">{selectFields.filter((field) => !["categoryId", "availabilityId"].includes(field.key)).map((field) => <label className="admin-field" key={field.key}><span>{field.label}</span><AdminSelect value={draft[field.key]} onChange={(event) => update(field.key, event.target.value)}><option value="">Select {field.label.toLowerCase()}</option>{choices(field.group, draft[field.key]).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</AdminSelect></label>)}<label className="admin-field"><span>Model year</span><AdminNumberInput label="Model year" min={1886} max={2027} value={draft.year} onChange={(event) => update("year", Number(event.target.value))} /></label><label className="admin-field"><span>Mileage (km)</span><AdminNumberInput label="Mileage" min={0} value={draft.mileage} onChange={(event) => update("mileage", Number(event.target.value))} /></label><label className="admin-field"><span>Engine size</span><input value={draft.engineSize} onChange={(event) => update("engineSize", event.target.value)} placeholder="e.g. 2.0 L" /></label></div></section>
        <section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Colors &amp; features</h3><p>Select the options that apply to this vehicle.</p></div></div><div className="admin-form-panel__body"><fieldset className="admin-fieldset"><legend>Available colors</legend><div className="admin-option-picks">{options.colors.filter((item) => item.active || draft.colorIds.includes(item.id)).map((item) => <label className="admin-option-pick" key={item.id}><input type="checkbox" checked={draft.colorIds.includes(item.id)} onChange={(event) => update("colorIds", event.target.checked ? [...draft.colorIds, item.id] : draft.colorIds.filter((id) => id !== item.id))} /><span className="admin-color-dot" style={{ background: item.color }} /><span>{item.name}</span></label>)}</div></fieldset><fieldset className="admin-fieldset"><legend>Features</legend><div className="admin-option-picks">{options.features.filter((item) => item.active || draft.featureIds.includes(item.id)).map((item) => <label className="admin-option-pick" key={item.id}><input type="checkbox" checked={draft.featureIds.includes(item.id)} onChange={(event) => update("featureIds", event.target.checked ? [...draft.featureIds, item.id] : draft.featureIds.filter((id) => id !== item.id))} /><span>{item.name}</span></label>)}</div></fieldset></div></section>
      </div>
      <aside className="admin-product-form__side"><section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Publishing</h3><p>Set up your product listing.</p></div></div><div className="admin-form-panel__body"><label className="admin-field"><span>Status</span><AdminSelect value={draft.status} onChange={(event) => update("status", event.target.value as DemoProduct["status"])}><option>Draft</option><option>Published</option></AdminSelect></label><label className="admin-field"><span>Category *</span><AdminSelect value={draft.categoryId} onChange={(event) => update("categoryId", event.target.value)} required><option value="">Select category</option>{choices("categories", draft.categoryId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</AdminSelect></label><label className="admin-field"><span>Availability</span><AdminSelect value={draft.availabilityId} onChange={(event) => update("availabilityId", event.target.value)}><option value="">Select availability</option>{choices("availability", draft.availabilityId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</AdminSelect></label></div></section><section className="admin-panel admin-form-panel"><div className="admin-panel__heading"><div><h3>Price &amp; inventory</h3><p>Keep the numbers clear.</p></div></div><div className="admin-form-panel__body"><label className="admin-field"><span>Price (USD) *</span><AdminNumberInput label="Price" min={1} step="0.01" value={draft.price || ""} onChange={(event) => update("price", Number(event.target.value))} placeholder="0.00" required /></label><label className="admin-field"><span>Quantity in stock</span><AdminNumberInput label="Quantity" min={0} step={1} value={draft.stock} onChange={(event) => update("stock", Number(event.target.value))} /></label><label className="admin-field"><span>SKU</span><input value={draft.sku} onChange={(event) => update("sku", event.target.value)} placeholder="Generated if left blank" /></label></div></section><div className="admin-tip admin-tip--stacked"><Settings2 aria-hidden="true" /><p>Need another brand, category or feature? Add it in Product Settings before using it here.</p><Link className="admin-text-link" to="/admin/product-settings"><Plus aria-hidden="true" />Manage options</Link></div></aside>
      <div className="admin-product-form__footer"><p className="admin-form-note"><Check aria-hidden="true" />Changes are saved only in this preview session.</p><div className="admin-toolbar__actions"><Link className="admin-button admin-button--secondary" to="/admin/get-all-products">Cancel</Link><button type="submit" className="admin-button admin-button--primary" disabled={imageLoading}><Save aria-hidden="true" />{product ? "Save changes" : "Save product"}</button></div>{error && <p className="admin-form-error" role="alert">{error}</p>}</div>
    </form>
  </div>;
}

export default function AdminProductEditor() {
  const { id } = useParams();
  const { products } = useAdminDemo();
  const product = products.find((item) => item.id === id);
  if (id && !product) return <div className="admin-workspace"><section className="admin-panel"><AdminEmpty title="This preview product is unavailable" description="Choose a sample product from your inventory, or create a new one." /><div className="admin-modal__actions"><Link className="admin-button admin-button--primary" to="/admin/get-all-products">Back to products</Link></div></section></div>;
  return <ProductForm key={id ?? "create"} product={product} />;
}
