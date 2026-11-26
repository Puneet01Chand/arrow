import "@/components/shared/loading-shimmer.css";
export function ContentSkeleton({ detail = false, cart = false, label }: { detail?: boolean; cart?: boolean; label?: string }) {
  return <div className={`content-skeleton ${detail ? "skeleton-detail" : cart ? "skeleton-cart" : ""}`} role="status" aria-busy="true">
    <span className="sr-only">{label ?? (cart ? "Restoring your bag" : "Loading products")}</span>
    {detail ? <><div className="skeleton-block loading-shimmer skeleton-photo"/><div><div className="skeleton-block loading-shimmer skeleton-title"/><div className="skeleton-block loading-shimmer skeleton-copy"/><div className="skeleton-block loading-shimmer skeleton-copy"/></div></> : <div className={cart ? "skeleton-cart-lines" : "product-grid"}>{Array.from({ length: cart ? 2 : 4 }, (_, index) => <div key={index}><div className="skeleton-block loading-shimmer skeleton-photo"/><div className="skeleton-block loading-shimmer skeleton-copy"/><div className="skeleton-block loading-shimmer skeleton-copy"/></div>)}</div>}
  </div>;
}
