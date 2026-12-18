import { useState } from "react";
import { SummaryNoteSkeleton, SummaryValueSkeleton, TableSkeleton } from "../../components/DashboardSkeletons";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import { ArrowRight, CarFront, Eye, EyeOff, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminSelect } from "../../components/AdminControls";
import { Badge, EmptyState, Modal, PageHeading, SearchField } from "../../components/DashboardUi";
import DashboardPagination from "../../components/DashboardPagination";
import { useDebouncedValue } from "../../components/useDebouncedValue";
import { useDeleteProductMutation, useGetAdminProductsQuery, useGetAdminProductSummaryQuery, useSetProductStatusMutation, type ProductStatus } from "../../../../redux/fetchers/admin/adminApi";
import { useGetCatalogOptionsQuery } from "../../../../redux/fetchers/products/productApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { formatPrice, selectCurrency } from "../../../../redux/fetchers/currency/currencySlice";
import { CAR_IMAGE_FALLBACK } from "../../../../utils/productDisplay";
import type { AdminProductRow } from "../../../../types/api";

const PAGE_SIZE = 10;
const STATUS_LABELS: Record<ProductStatus, string> = { PUBLISHED: "Published", DRAFT: "Draft", ARCHIVED: "Archived" };
const STATUS_TONES: Record<ProductStatus, string> = { PUBLISHED: "published", DRAFT: "pending", ARCHIVED: "sold" };

export default function AdminProducts() {
  const currency = useSelector(selectCurrency);
  const [search, setSearch] = useState("");
  const [brandId, setBrandId] = useState("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [stock, setStock] = useState<"low" | "out" | "">("");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<AdminProductRow | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const { data: options } = useGetCatalogOptionsQuery();
  const { data: summary, isError: summaryFailed } = useGetAdminProductSummaryQuery();
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminProductsQuery({
    page, limit: PAGE_SIZE, search: debouncedSearch || undefined, brandId: brandId || undefined, status: status || undefined, stock: stock || undefined,
  });
  const [setProductStatus] = useSetProductStatusMutation();
  const [deleteProduct, { isLoading: removing }] = useDeleteProductMutation();
  const rows = data?.items ?? [];

  const changeFilter = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setPage(1); };

  const togglePublished = async (product: AdminProductRow) => {
    const next: ProductStatus = product.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await setProductStatus({ id: product.id, status: next }).unwrap();
      toast.success(next === "PUBLISHED" ? `${product.name} is live on the storefront.` : `${product.name} moved to drafts.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't change the product status."));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      const result = await deleteProduct(deleting.id).unwrap();
      toast.success(result.archived ? `${deleting.name} has orders, so it was archived instead of deleted.` : `${deleting.name} was deleted.`);
      setDeleting(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't delete this product."));
    }
  };

  const cards = [
    { title: "Total listings", count: summary?.total, note: `${summary?.units ?? 0} vehicles in stock` },
    { title: "Published", count: summary?.published, note: "Live on the storefront" },
    { title: "Low stock", count: summary?.lowStock, note: `${summary?.outOfStock ?? 0} out of stock` },
    { title: "Drafts", count: summary?.drafts, note: "Waiting to be published" },
  ];

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Your vehicle collection" title="Products" description="Keep your inventory organized and ready for its next driver.">
        <Link to="/admin/create-product" className="admin-button admin-button--primary"><Plus aria-hidden="true" />Add product</Link>
      </PageHeading>
      <div className="admin-summary-cards">
        {cards.map((item) => <article key={item.title}><p>{item.title}</p><strong>{summary || summaryFailed ? item.count ?? "—" : <SummaryValueSkeleton />}</strong><span>{summary || summaryFailed ? item.note : <SummaryNoteSkeleton />}</span></article>)}
      </div>
      <section className="admin-panel" aria-label="Products list" aria-busy={isFetching}>
        <div className="admin-table-toolbar">
          <SearchField value={search} onChange={changeFilter(setSearch)} placeholder="Search product, model or SKU…" />
          <div className="admin-toolbar__actions">
            <label className="admin-select"><span className="sr-only">Filter by brand</span>
              <AdminSelect value={brandId} onChange={(event) => changeFilter(setBrandId)(event.target.value)}>
                <option value="">All brands</option>
                {options?.brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </AdminSelect>
            </label>
            <label className="admin-select"><span className="sr-only">Product status</span>
              <AdminSelect value={status} onChange={(event) => changeFilter(setStatus)(event.target.value as ProductStatus | "")}>
                <option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
              </AdminSelect>
            </label>
            <label className="admin-select"><span className="sr-only">Stock level</span>
              <AdminSelect value={stock} onChange={(event) => changeFilter(setStock)(event.target.value as "low" | "out" | "")}>
                <option value="">Any stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
              </AdminSelect>
            </label>
          </div>
        </div>
        {isLoading ? <TableSkeleton lead="media" label="Loading products…" columns={["Product", "Category", "Colours", "Saved", "Stock", "Price", "Status", { label: "Actions", right: true }]} /> : isError ? (
          <EmptyState title="We couldn't load your products" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : rows.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Category</th><th>Colours</th><th title="Customers who saved this car to their wishlist">Saved</th><th>Stock</th><th>Price</th><th>Status</th><th className="admin-table__right">Actions</th></tr></thead>
              <tbody>
                {rows.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-product-cell">
                        <img src={product.image ?? CAR_IMAGE_FALLBACK} alt={product.name} />
                        <div><Link to={`/admin/update-product/${product.id}`}>{product.name}</Link><span className="admin-cell-note">{product.sku} · {product.brand} · {product.year}</span></div>
                      </div>
                    </td>
                    <td>{product.category}</td>
                    <td>{product.colorCount}</td>
                    <td>{product.wishlistCount}</td>
                    <td><span className={`admin-stock-count${product.totalStock <= 3 ? " admin-stock-count--low" : ""}`}><span />{product.totalStock === 0 ? "Out of stock" : `${product.totalStock} available`}</span></td>
                    <td className="admin-table__amount">{formatPrice(product.price, currency)}</td>
                    <td><Badge tone={STATUS_TONES[product.status]}>{STATUS_LABELS[product.status]}</Badge>{product.isFeatured && <span className="admin-cell-note">Featured</span>}</td>
                    <td>
                      <div className="admin-row-actions">
                        <Link className="admin-icon-button" to={`/admin/update-product/${product.id}`} aria-label={`Edit ${product.name}`}><Pencil aria-hidden="true" /></Link>
                        {product.status !== "ARCHIVED" && (
                          <button type="button" className="admin-icon-button" onClick={() => togglePublished(product)} aria-label={product.status === "PUBLISHED" ? `Unpublish ${product.name}` : `Publish ${product.name}`} title={product.status === "PUBLISHED" ? "Move to drafts" : "Publish"}>
                            {product.status === "PUBLISHED" ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                          </button>
                        )}
                        <button type="button" className="admin-icon-button" onClick={() => setDeleting(product)} aria-label={`Delete ${product.name}`}><Trash2 aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState />}
        <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data?.meta.total ?? 0} onChange={setPage} /></div>
      </section>
      <div className="admin-tip">
        <CarFront aria-hidden="true" />
        <p>Consistent options make adding a car easier. Manage brands, colours and other product fields in one place.</p>
        <Link className="admin-text-link" to="/admin/product-settings"><Settings2 aria-hidden="true" />Product settings <ArrowRight aria-hidden="true" /></Link>
      </div>

      <Modal open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }} title={`Delete ${deleting?.name ?? "product"}?`} description="Products that already have orders are archived instead, so order history stays intact.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeleting(null)}>Keep it</button>
          <button type="button" className="admin-button admin-button--primary" onClick={remove} disabled={removing}>{removing ? "Deleting…" : "Delete product"}</button>
        </div></div>
      </Modal>
    </div>
  );
}
