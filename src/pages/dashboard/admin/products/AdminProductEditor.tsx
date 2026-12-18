import { useState, type FormEvent } from "react";
import { EditorSkeleton } from "../../components/DashboardSkeletons";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ImagePlus, Plus, Save, Settings2, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminNumberInput, AdminSelect } from "../../components/AdminControls";
import { EmptyState, PageHeading } from "../../components/DashboardUi";
import { useCreateProductMutation, useGetAdminProductQuery, useGetExchangeRateQuery, useGetUploadSignatureMutation, useUpdateProductMutation } from "../../../../redux/fetchers/admin/adminApi";
import { useGetCatalogOptionsQuery } from "../../../../redux/fetchers/products/productApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { uploadToCloudinary } from "../../../../utils/cloudinaryUpload";
import type { AdminProduct, CatalogOption, OptionGroupKey } from "../../../../types/api";
import { convertedPrice, draftFromProduct, draftToInput, emptyDraft, MAX_IMAGES_PER_VARIANT, MAX_VARIANTS, newVariant, validateDraft, type PriceField, type ProductDraft, type VariantDraft } from "./productDraft";

type IdField = "bodyTypeId" | "fuelTypeId" | "transmissionId" | "conditionId" | "warrantyId" | "availabilityId";
const SPEC_FIELDS: { key: IdField; group: OptionGroupKey; label: string }[] = [
  { key: "bodyTypeId", group: "bodyTypes", label: "Body type" },
  { key: "fuelTypeId", group: "fuelTypes", label: "Fuel type" },
  { key: "transmissionId", group: "transmissions", label: "Transmission" },
  { key: "conditionId", group: "conditions", label: "Condition" },
  { key: "warrantyId", group: "warranties", label: "Warranty type" },
];

function ProductForm({ product }: { product?: AdminProduct }) {
  const navigate = useNavigate();
  const { data: options, isLoading: optionsLoading } = useGetCatalogOptionsQuery();
  const [draft, setDraft] = useState<ProductDraft>(() => (product ? draftFromProduct(product) : emptyDraft()));
  const [error, setError] = useState("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [getSignature] = useGetUploadSignatureMutation();
  const [createProduct, { isLoading: creating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateProductMutation();
  const saving = creating || updating;

  const update = <Key extends keyof ProductDraft>(key: Key, value: ProductDraft[Key]) => setDraft((current) => ({ ...current, [key]: value }));
  const { data: exchangeRate, isError: rateFailed } = useGetExchangeRateQuery();
  // New products fill the other currency automatically; existing ones keep the prices already set unless the admin opts in.
  const [autoConvert, setAutoConvert] = useState(!product);
  const updatePrice = (field: PriceField, value: string) => {
    if (!autoConvert || !exchangeRate) return update(field, value);
    const other = convertedPrice(field, value, exchangeRate.rate);
    setDraft((current) => ({ ...current, [field]: value, [other.field]: other.value }));
  };
  const updateVariant = (key: string, patch: Partial<VariantDraft>) =>
    setDraft((current) => ({ ...current, variants: current.variants.map((variant) => (variant.key === key ? { ...variant, ...patch } : variant)) }));
  const setDefaultVariant = (key: string) =>
    setDraft((current) => ({ ...current, variants: current.variants.map((variant) => ({ ...variant, isDefault: variant.key === key })) }));
  const removeVariant = (key: string) =>
    setDraft((current) => {
      const variants = current.variants.filter((variant) => variant.key !== key);
      if (variants.length && !variants.some((variant) => variant.isDefault)) variants[0] = { ...variants[0], isDefault: true };
      return { ...current, variants };
    });

  /** Active options, plus the current value when it has since been deactivated. */
  const choices = (group: OptionGroupKey, selected: string, fallbackLabel?: string): Pick<CatalogOption, "id" | "name">[] => {
    const list = options?.[group] ?? [];
    if (selected && !list.some((item) => item.id === selected)) return [{ id: selected, name: `${fallbackLabel ?? "Current option"} (inactive)` }, ...list];
    return list;
  };

  const uploadImages = async (variant: VariantDraft, files: File[]) => {
    if (!files.length) return;
    if (variant.images.length + files.length > MAX_IMAGES_PER_VARIANT) {
      setError(`Each colour can have up to ${MAX_IMAGES_PER_VARIANT} images.`);
      return;
    }
    setUploadingKey(variant.key);
    setError("");
    try {
      const signature = await getSignature("products").unwrap();
      const colorName = options?.colors.find((color) => color.id === variant.colorId)?.name;
      const alt = [draft.name.trim(), colorName && `in ${colorName}`].filter(Boolean).join(" ") || undefined;
      const uploaded: VariantDraft["images"] = [];
      // One at a time: keeps memory low for large photos and stops at the first failure.
      for (const file of files) {
        const image = await uploadToCloudinary(file, signature);
        uploaded.push({ url: image.url, publicId: image.publicId, alt });
      }
      setDraft((current) => ({
        ...current,
        variants: current.variants.map((item) => (item.key === variant.key ? { ...item, images: [...item.images, ...uploaded] } : item)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : apiErrorMessage(err, "An image could not be uploaded."));
    } finally {
      setUploadingKey(null);
    }
  };

  const moveImage = (variant: VariantDraft, index: number) => {
    if (index === 0) return;
    const images = [...variant.images];
    const [image] = images.splice(index, 1);
    updateVariant(variant.key, { images: [image, ...images] });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = validateDraft(draft);
    if (problem) return setError(problem);
    setError("");
    try {
      const body = draftToInput(draft);
      if (product) await updateProduct({ id: product.id, body }).unwrap();
      else await createProduct(body).unwrap();
      toast.success(product ? "Product updated." : "Product created.");
      navigate("/admin/get-all-products");
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save this product."));
    }
  };

  if (optionsLoading) return <EditorSkeleton title="Loading product options…" />;
  const usedColors = new Set(draft.variants.map((variant) => variant.colorId));
  const totalStock = draft.variants.filter((variant) => variant.active).reduce((sum, variant) => sum + variant.stock, 0);

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Build your next listing" title={product ? `Edit ${product.name}` : "Add a product"} description="Each colour has its own photos and stock, so buyers see the right car when they switch colour.">
        <Link className="admin-button admin-button--secondary" to="/admin/get-all-products"><ArrowLeft aria-hidden="true" />Back to products</Link>
      </PageHeading>
      <form className="admin-form admin-product-form" onSubmit={save} noValidate>
        <div className="admin-product-form__main">
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading"><div><h3>Product information</h3><p>The essentials buyers want to know.</p></div></div>
            <div className="admin-form-panel__body">
              <label className="admin-field"><span>Product name *</span><input value={draft.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Toyota Camry Hybrid" maxLength={120} required /></label>
              <div className="admin-field-grid">
                <label className="admin-field"><span>Brand *</span>
                  <AdminSelect value={draft.brandId} onChange={(event) => update("brandId", event.target.value)} required>
                    <option value="">Select brand</option>
                    {choices("brands", draft.brandId, product?.brand).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </AdminSelect>
                </label>
                <label className="admin-field"><span>Model *</span><input value={draft.model} onChange={(event) => update("model", event.target.value)} placeholder="e.g. Corolla, X5, Model S" maxLength={100} required /></label>
              </div>
              <label className="admin-field"><span>Short description *</span><textarea rows={2} value={draft.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} placeholder="A quick introduction shown on product cards…" maxLength={240} /><small>{draft.shortDescription.length}/240 characters</small></label>
              <label className="admin-field"><span>Full description *</span><textarea rows={6} value={draft.description} onChange={(event) => update("description", event.target.value)} placeholder="Share more about the vehicle, its comfort and its features…" maxLength={10000} /></label>
              <label className="admin-field"><span>Tags</span><input value={draft.tags} onChange={(event) => update("tags", event.target.value)} placeholder="e.g. hybrid, family, city" /><small>Separate tags with commas. They help search.</small></label>
            </div>
          </section>

          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading">
              <div><h3>Colours, photos &amp; stock</h3><p>Add each colour you sell. The default colour is shown first on the storefront.</p></div>
              <span className="admin-count">{draft.variants.length}/{MAX_VARIANTS}</span>
            </div>
            <div className="admin-form-panel__body">
              {draft.variants.map((variant, index) => {
                const swatch = options?.colors.find((color) => color.id === variant.colorId)?.color;
                const busy = uploadingKey === variant.key;
                return (
                  <fieldset className="admin-fieldset admin-variant" key={variant.key} style={{ border: "1px solid var(--dashboard-border)", borderRadius: 8, padding: 16, display: "grid", gap: 14, opacity: variant.active ? 1 : 0.7 }}>
                    <legend style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 6px" }}>
                      {swatch && <span className="admin-color-dot" style={{ background: swatch }} />}
                      Colour {index + 1}{variant.isDefault ? " · Default" : ""}{variant.active ? "" : " · Hidden"}
                    </legend>
                    <div className="admin-field-grid">
                      <label className="admin-field"><span>Colour *</span>
                        <AdminSelect value={variant.colorId} onChange={(event) => updateVariant(variant.key, { colorId: event.target.value })} required>
                          <option value="">Select colour</option>
                          {choices("colors", variant.colorId, variant.colorLabel).filter((color) => color.id === variant.colorId || !usedColors.has(color.id)).map((color) => <option key={color.id} value={color.id}>{color.name}</option>)}
                        </AdminSelect>
                      </label>
                      <label className="admin-field"><span>Stock *</span><AdminNumberInput label={`Stock for colour ${index + 1}`} min={0} max={100000} step={1} value={variant.stock} onChange={(event) => updateVariant(variant.key, { stock: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} /></label>
                      <label className="admin-field"><span>Display name</span><input value={variant.name} onChange={(event) => updateVariant(variant.key, { name: event.target.value })} placeholder="Defaults to the colour name" maxLength={80} /></label>
                      <label className="admin-field"><span>Variant SKU</span><input value={variant.sku} onChange={(event) => updateVariant(variant.key, { sku: event.target.value })} placeholder="Generated if left blank" maxLength={40} /></label>
                    </div>

                    <div className="admin-field">
                      <span>Photos for this colour * <small>({variant.images.length}/{MAX_IMAGES_PER_VARIANT}, the first is the cover)</small></span>
                      {variant.images.length > 0 && (
                        <div className="admin-image-previews">
                          {variant.images.map((image, imageIndex) => (
                            <div key={`${image.url}-${imageIndex}`}>
                              <img src={image.url} alt={image.alt ?? `Colour ${index + 1} photo ${imageIndex + 1}`} />
                              {imageIndex === 0 ? <span>Cover</span> : (
                                <button type="button" style={{ position: "absolute", bottom: 6, left: 6, fontSize: 10, background: "#fff", borderRadius: 3, padding: "2px 5px" }} onClick={() => moveImage(variant, imageIndex)}>Make cover</button>
                              )}
                              <button type="button" aria-label={`Remove photo ${imageIndex + 1} of colour ${index + 1}`} onClick={() => updateVariant(variant.key, { images: variant.images.filter((_, itemIndex) => itemIndex !== imageIndex) })}><X aria-hidden="true" /></button>
                            </div>
                          ))}
                        </div>
                      )}
                      {variant.images.length < MAX_IMAGES_PER_VARIANT && (
                        <label className="admin-upload" style={{ minHeight: 110, cursor: busy ? "progress" : "pointer" }}>
                          <span><ImagePlus aria-hidden="true" /></span>
                          <strong>{busy ? "Uploading…" : "Click to add photos"}</strong>
                          <span>JPG, PNG, WebP or AVIF</span>
                          <input type="file" className="sr-only" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingKey !== null}
                            onChange={(event) => { const files = Array.from(event.target.files ?? []); event.target.value = ""; void uploadImages(variant, files); }} />
                        </label>
                      )}
                    </div>

                    <div className="admin-toolbar__actions" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                        <label className="admin-check"><input type="radio" name="default-variant" checked={variant.isDefault} onChange={() => setDefaultVariant(variant.key)} disabled={!variant.active} /><span><Star aria-hidden="true" style={{ width: 12, height: 12, display: "inline" }} /> Default colour</span></label>
                        <label className="admin-check"><input type="checkbox" checked={variant.active} onChange={(event) => updateVariant(variant.key, { active: event.target.checked, ...(event.target.checked ? {} : { isDefault: false }) })} /><span>Show on storefront</span></label>
                      </div>
                      {draft.variants.length > 1 && (
                        <button type="button" className="admin-button admin-button--secondary" onClick={() => removeVariant(variant.key)}><Trash2 aria-hidden="true" />Remove colour</button>
                      )}
                    </div>
                  </fieldset>
                );
              })}
              {draft.variants.length < MAX_VARIANTS && (
                <button type="button" className="admin-button admin-button--secondary" onClick={() => update("variants", [...draft.variants, newVariant(draft.variants.length === 0)])}><Plus aria-hidden="true" />Add another colour</button>
              )}
            </div>
          </section>

          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading"><div><h3>Vehicle specifications</h3><p>A closer look at the details.</p></div></div>
            <div className="admin-form-panel__body admin-field-grid">
              {SPEC_FIELDS.map((field) => (
                <label className="admin-field" key={field.key}><span>{field.label}</span>
                  <AdminSelect value={draft[field.key]} onChange={(event) => update(field.key, event.target.value)}>
                    <option value="">Select {field.label.toLowerCase()}</option>
                    {choices(field.group, draft[field.key]).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </AdminSelect>
                </label>
              ))}
              <label className="admin-field"><span>Model year *</span><AdminNumberInput label="Model year" min={1950} max={new Date().getFullYear() + 1} value={draft.year} onChange={(event) => update("year", Math.floor(Number(event.target.value) || 0))} /></label>
              <label className="admin-field"><span>Mileage (km)</span><AdminNumberInput label="Mileage" min={0} max={2000000} value={draft.mileage} onChange={(event) => update("mileage", Math.max(0, Math.floor(Number(event.target.value) || 0)))} /></label>
              <label className="admin-field"><span>Engine size</span><input value={draft.engineSize} onChange={(event) => update("engineSize", event.target.value)} placeholder="e.g. 2.0 L" maxLength={30} /></label>
            </div>
          </section>

          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading"><div><h3>Features</h3><p>Select the equipment this vehicle has.</p></div></div>
            <div className="admin-form-panel__body">
              <div className="admin-option-picks">
                {(options?.features ?? []).map((item) => (
                  <label className="admin-option-pick" key={item.id}>
                    <input type="checkbox" checked={draft.featureIds.includes(item.id)} onChange={(event) => update("featureIds", event.target.checked ? [...draft.featureIds, item.id] : draft.featureIds.filter((id) => id !== item.id))} />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="admin-product-form__side">
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading"><div><h3>Publishing</h3><p>Decide where this listing appears.</p></div></div>
            <div className="admin-form-panel__body">
              <label className="admin-field"><span>Status</span>
                <AdminSelect value={draft.status} onChange={(event) => update("status", event.target.value as ProductDraft["status"])}>
                  <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
                </AdminSelect>
              </label>
              <label className="admin-field"><span>Category *</span>
                <AdminSelect value={draft.categoryId} onChange={(event) => update("categoryId", event.target.value)} required>
                  <option value="">Select category</option>
                  {choices("categories", draft.categoryId, product?.category).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </AdminSelect>
              </label>
              <label className="admin-field"><span>Availability</span>
                <AdminSelect value={draft.availabilityId} onChange={(event) => update("availabilityId", event.target.value)}>
                  <option value="">Select availability</option>
                  {choices("availability", draft.availabilityId, product?.availability ?? undefined).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </AdminSelect>
              </label>
              <label className="admin-check"><input type="checkbox" checked={draft.isFeatured} onChange={(event) => update("isFeatured", event.target.checked)} /><span>Feature on the home page</span></label>
              <label className="admin-check"><input type="checkbox" checked={draft.showInExplore} onChange={(event) => update("showInExplore", event.target.checked)} /><span>Show in “Explore” on the home page</span></label>
            </div>
          </section>
          <section className="admin-panel admin-form-panel">
            <div className="admin-panel__heading"><div><h3>Price</h3><p>Both currencies are shown to buyers.</p></div></div>
            <div className="admin-form-panel__body">
              <label className="admin-check"><input type="checkbox" checked={autoConvert} disabled={!exchangeRate} onChange={(event) => setAutoConvert(event.target.checked)} /><span>Fill the other currency automatically</span></label>
              <p className="admin-form-note">{exchangeRate
                ? <>1 USD = ৳{exchangeRate.rate.toLocaleString(undefined, { maximumFractionDigits: 2 })} · {exchangeRate.source === "live" ? `market rate${exchangeRate.updatedAt ? `, updated ${new Date(exchangeRate.updatedAt).toLocaleDateString()}` : ""}` : "fallback rate (the live rate couldn't be fetched)"}. You can still edit either price by hand.</>
                : rateFailed ? "The exchange rate couldn't be loaded, so enter both prices by hand." : "Loading the current exchange rate…"}</p>
              <label className="admin-field"><span>Price (USD) *</span><AdminNumberInput label="USD price" min={1} step="0.01" value={draft.priceUsd} onChange={(event) => updatePrice("priceUsd", event.target.value)} placeholder="0.00" required /></label>
              <label className="admin-field"><span>Compare-at price (USD)</span><AdminNumberInput label="USD compare-at price" min={1} step="0.01" value={draft.compareAtPriceUsd} onChange={(event) => updatePrice("compareAtPriceUsd", event.target.value)} placeholder="Optional, shown struck through" /></label>
              <label className="admin-field"><span>Price (BDT) *</span><AdminNumberInput label="BDT price" min={1} step="0.01" value={draft.priceBdt} onChange={(event) => updatePrice("priceBdt", event.target.value)} placeholder="0.00" required /></label>
              <label className="admin-field"><span>Compare-at price (BDT)</span><AdminNumberInput label="BDT compare-at price" min={1} step="0.01" value={draft.compareAtPriceBdt} onChange={(event) => updatePrice("compareAtPriceBdt", event.target.value)} placeholder="Optional, shown struck through" /></label>
              {Number(draft.priceBdt) > 999_999.99 && <p className="admin-form-note">Card payments are limited to ৳999,999.99 per order, so BDT checkout won't be available for this car. Buyers can still pay in USD.</p>}
              <label className="admin-field"><span>Product SKU</span><input value={draft.sku} onChange={(event) => update("sku", event.target.value)} placeholder="Generated if left blank" maxLength={40} /></label>
              <p className="admin-form-note">{totalStock} vehicles in stock across visible colours.</p>
            </div>
          </section>
          <div className="admin-tip admin-tip--stacked">
            <Settings2 aria-hidden="true" />
            <p>Need another brand, colour or feature? Add it in Product Settings first.</p>
            <Link className="admin-text-link" to="/admin/product-settings"><Plus aria-hidden="true" />Manage options</Link>
          </div>
        </aside>

        <div className="admin-product-form__footer">
          {error ? <p className="admin-form-error" role="alert">{error}</p> : <p className="admin-form-note">Uploaded photos are stored securely in your media library.</p>}
          <div className="admin-toolbar__actions">
            <Link className="admin-button admin-button--secondary" to="/admin/get-all-products">Cancel</Link>
            <button type="submit" className="admin-button admin-button--primary" disabled={saving || uploadingKey !== null}><Save aria-hidden="true" />{saving ? "Saving…" : product ? "Save changes" : "Save product"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function AdminProductEditor() {
  const { id } = useParams();
  const { data: product, isLoading, isError } = useGetAdminProductQuery(id ?? "", { skip: !id, refetchOnMountOrArgChange: true });
  if (id && isLoading) return <EditorSkeleton title="Loading product…" />;
  if (id && (isError || !product)) {
    return (
      <div className="admin-workspace"><section className="admin-panel">
        <EmptyState title="This product is unavailable" description="It may have been deleted. Choose another product from your inventory." />
        <div className="admin-modal__actions"><Link className="admin-button admin-button--primary" to="/admin/get-all-products">Back to products</Link></div>
      </section></div>
    );
  }
  return <ProductForm key={product?.id ?? "create"} product={product} />;
}
