"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAdminToast } from "./admin-toast";
import { Plus, Pencil, Archive } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { AdminDialog as Modal } from "./admin-dialog";
import { AdminHeading } from "./admin-heading";
import { readCategories } from "@/lib/managed-categories";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";
import { AssetImage } from "@/components/shared/asset-image";
import { AdminLoading } from "./admin-loading";
import { ProductForm } from "./product-form";
import "./product-form.css";
import { SaveFeedback } from "./use-deferred-image";
export function ProductsManager() {
  return <Suspense fallback={<AdminLoading kind="table" label="Opening products"/>}><ProductsWorkspace /></Suspense>;
}
function ProductsWorkspace() {
  const params = useSearchParams();
  const notify = useAdminToast();
  const { state, ready, catalogueOnline, catalogueError, importProducts, archiveProduct } = useLocalStore();
  const categories = readCategories(state.categories, state.products);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const requestedEdit = state.products.find(product=>product.slug===params.get("edit"));
  const [closedEdit,setClosedEdit]=useState(false);
  const currentEditing = editing ?? (!closedEdit ? requestedEdit : undefined);
  const [adding, setAdding] = useState(params.get("new") === "1");
  const [archive, setArchive] = useState<Product | null>(null);
  const [message, setMessage] = useState("");
  const [operationError, setOperationError] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = state.products.filter(
    (product) =>
      product.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (category === "all" || product.category === category) &&
      (status === "all" || product.status === status),
  );
  return (
    <>
      <AdminHeading
        title="Products"
        description="Manage the products, prices, and availability shown in your storefront."
        note="Products are saved in Firebase Realtime Database and shared with the storefront."
        action={
          <button
            className="button button-dark"
            disabled={!ready || !catalogueOnline || !categories.length}
            onClick={() => setAdding(true)}
          >
            <Plus size={17} />
            Add product
          </button>
        }
      />
      <div className="form-actions"><button className="text-button" disabled={!ready || !catalogueOnline || busy} onClick={async () => {
        setBusy(true); setOperationError("");
        try { const result = await importProducts(); if (result.error) setOperationError(result.error); else { setMessage("Starter catalogue loaded. Products already in Firebase were kept as they are."); notify("Starter catalogue loaded."); } }
        finally { setBusy(false); }
      }}>{busy ? "Saving…" : "Load starter catalogue"}</button><span className="catalogue-note">Adds the starter Aerovate products that are not in Firebase yet. Existing products are never replaced.</span></div>
      <SaveFeedback stage={busy ? (archive ? "Archiving product…" : "Importing products…") : ""}/>
      {(operationError || catalogueError) && <p className="form-error" role="alert">{operationError || catalogueError}</p>}
      <div className="admin-filter-bar">
        <label>
          Product search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search names"
          />
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option value={category.id} key={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>
      </div>
      <p role="status" className="form-success">
        {message || `${filtered.length} products`}
      </p>
      <section className="admin-panel table-scroll">
        <table>
          <caption className="sr-only">Product catalogue</caption>
          <thead>
            <tr>
              <th>Product</th>
              <th>Collection</th>
              <th>Price</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.slug}>
                <td className="table-product">
                  <div className="admin-product-identity"><div className="admin-product-thumb"><AssetImage key={product.image} src={product.image} alt="" sizes="52px"/></div><div><Link href={`/products/${product.slug}`}>{product.name}</Link>
</div></div>
                </td>
                <td><div className="admin-collection-cell"><span>{categories.find(item => item.id === product.category)?.name}</span><div className="admin-product-flags">{product.featured && <small>Featured</small>}{product.popular && <small>Bestseller</small>}{product.tag?.trim() && <small>{product.tag}</small>}</div></div></td>
                <td><div className="product-list-price"><strong>{formatPrice(product.price)}</strong>{product.compareAtPrice !== undefined && product.compareAtPrice > product.price && <span><del>{formatPrice(product.compareAtPrice)}</del><em>{Math.round((product.compareAtPrice - product.price) / product.compareAtPrice * 100)}% off</em></span>}</div></td>
                <td><span className={`admin-status admin-status-${product.status}`}>{product.status}</span></td>
                <td>
                  <div className="row-actions">
                    <button
                      className="text-button"
                      onClick={() => setEditing(product)}
                    >
                      <Pencil size={15} />
                      Edit<span className="sr-only"> {product.name}</span>
                    </button>
                    {product.status === "active" && (
                      <button
                        className="text-button"
                        onClick={() => setArchive(product)}
                      >
                        <Archive size={15} />
                        Archive<span className="sr-only"> {product.name}</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="empty-state">
            No matching products. Adjust your search or filters.
          </p>
        )}
      </section>
      <Modal
        open={adding || !!currentEditing}
        onClose={() => {
          setAdding(false);
          setEditing(null); setClosedEdit(true);
        }}
        title={currentEditing ? "Edit product" : "Add Product"}
      >
        {(adding || currentEditing) && (
          <ProductForm
            key={currentEditing?.slug ?? "new"}
            product={currentEditing ?? undefined}
            initialCategory={categories.some(c=>c.id===params.get("category"))?params.get("category")??undefined:undefined}
            onCancel={() => { setAdding(false); setEditing(null); setClosedEdit(true); }}
            onSaved={(name) => {
              setAdding(false);
              setEditing(null); setClosedEdit(true);
              setMessage(`${name} saved. The storefront now uses these values.`);
              notify(`${name} saved successfully.`);
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!archive}
        onClose={() => setArchive(null)}
        title="Archive this product?"
      >
        <p>
          {archive?.name} will be hidden from the storefront. Existing bag items
          will show an availability warning.
        </p>
        {operationError && <p className="form-error" role="alert">{operationError}</p>}
        <div className="form-actions">
          <button
            className="button button-outline"
            onClick={() => setArchive(null)}
          >
            Cancel
          </button>
          <button
            className="button button-dark"
            disabled={busy}
            onClick={async () => {
              if (archive) {
                setBusy(true); setOperationError("");
                const result = await archiveProduct(archive.slug);
                setBusy(false);
                if (result.error) { setOperationError(result.error); return; }
                notify(`${archive.name} archived.`);
                setMessage(
                  "Product archived. Restore it by editing its status.",
                );
              }
              setArchive(null);
            }}
          >
            {busy ? "Archiving…" : "Confirm archive"}
          </button>
        </div>
      </Modal>
    </>
  );
}
