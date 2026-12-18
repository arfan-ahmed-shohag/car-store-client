import { AdminSelect } from "../../components/AdminControls";
import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, CarFront, Pencil, Plus, Settings2 } from "lucide-react";
import { AdminBadge, AdminEmpty, AdminPageHeading, AdminSearch } from "./AdminUi";
import { useAdminDemo } from "./adminDemoContext";
import { money } from "./adminDemoData";
import DashboardPagination from "../../components/DashboardPagination";

export default function AdminProducts() {
  const { products, options } = useAdminDemo();
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const filtered = products.filter((product) => `${product.name} ${product.model} ${product.sku}`.toLowerCase().includes(search.toLowerCase()) && (!brand || product.brandId === brand) && (!status || product.status === status));
  const pageSize = 6;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  return <div className="admin-workspace"><AdminPageHeading eyebrow="Your vehicle collection" title="Products" description="Keep your inventory organized and ready for its next driver."><Link to="/admin/create-product" className="admin-button admin-button--primary"><Plus aria-hidden="true" />Add product</Link></AdminPageHeading>
    <div className="admin-summary-cards">{[{ title: "Total listings", count: products.length, note: "Across your collection" }, { title: "Published", count: products.filter((item) => item.status === "Published").length, note: "Ready for the storefront" }, { title: "Low stock", count: products.filter((item) => item.stock > 0 && item.stock <= 3).length, note: "3 or fewer vehicles" }, { title: "Drafts", count: products.filter((item) => item.status === "Draft").length, note: "Waiting to be published" }].map((item) => <article key={item.title}><p>{item.title}</p><strong>{item.count}</strong><span>{item.note}</span></article>)}</div>
    <section className="admin-panel" aria-label="Products list"><div className="admin-table-toolbar"><AdminSearch value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search product, model or SKU…" /><div className="admin-toolbar__actions"><label className="admin-select"><span className="sr-only">Filter by brand</span><AdminSelect value={brand} onChange={(event) => { setBrand(event.target.value); setPage(1); }}><option value="">All brands</option>{options.brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</AdminSelect></label><label className="admin-select"><span className="sr-only">Product status</span><AdminSelect value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option>Published</option><option>Draft</option></AdminSelect></label></div></div>
      {filtered.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Status</th><th><span className="sr-only">Edit</span></th></tr></thead><tbody>{filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((product) => <tr key={product.id}><td><div className="admin-product-cell"><img src={product.images[0]} alt={product.name} /><div><Link to={`/admin/update-product/${product.id}`}>{product.name}</Link><span className="admin-cell-note">{product.sku} · {product.model} · {product.year}</span></div></div></td><td>{options.categories.find((item) => item.id === product.categoryId)?.name ?? "—"}</td><td><span className={`admin-stock-count${product.stock <= 3 ? " admin-stock-count--low" : ""}`}><span />{product.stock === 0 ? "Out of stock" : `${product.stock} available`}</span></td><td className="admin-table__amount">{money(product.price)}</td><td><AdminBadge>{product.status}</AdminBadge></td><td><Link className="admin-icon-button" to={`/admin/update-product/${product.id}`} aria-label={`Edit ${product.name}`}><Pencil aria-hidden="true" /></Link></td></tr>)}</tbody></table></div> : <AdminEmpty />}
      <div className="admin-table-pagination"><DashboardPagination current={currentPage} pageSize={pageSize} total={filtered.length} onChange={setPage} /></div>
    </section><div className="admin-tip"><CarFront aria-hidden="true" /><p>Consistent options make adding a car easier. Manage brands, categories and other product fields in one place.</p><Link className="admin-text-link" to="/admin/product-settings"><Settings2 aria-hidden="true" />Product settings <ArrowRight aria-hidden="true" /></Link></div>
  </div>;
}
