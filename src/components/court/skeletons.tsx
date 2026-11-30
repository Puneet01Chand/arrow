import "@/components/shared/loading-shimmer.css";

// Placeholders shaped like the content they stand in for, so nothing jumps
// when the catalogue arrives.
export function TileGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="tiles tiles--skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading products</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="tile tile--skeleton" aria-hidden="true">
          <span className="tile__frame loading-shimmer" />
          <span className="skel skel--line loading-shimmer" />
          <span className="skel skel--title loading-shimmer" />
          <span className="skel skel--line skel--short loading-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div className="court pdp" role="status" aria-busy="true">
      <span className="sr-only">Loading product</span>
      <div className="wrap pdp__top" aria-hidden="true">
        <span className="skel skel--crumbs loading-shimmer" />
        <div className="pdp__grid">
          <span className="media__frame media__frame--skeleton loading-shimmer" />
          <div className="pdp__info">
            <span className="skel skel--line loading-shimmer" />
            <span className="skel skel--display loading-shimmer" />
            <span className="skel skel--title skel--short loading-shimmer" />
            <span className="skel skel--para loading-shimmer" />
            <span className="skel skel--button loading-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShopPageSkeleton() {
  return (
    <div className="court shop-page" role="status" aria-busy="true">
      <span className="sr-only">Loading the shop</span>
      <div className="shop-hero" aria-hidden="true">
        <div className="shop-hero__ground" />
        <div className="wrap shop-hero__inner">
          <span className="skel skel--crumbs loading-shimmer" />
          <span className="skel skel--display loading-shimmer" />
          <span className="skel skel--para loading-shimmer" />
        </div>
      </div>
      <div className="wrap shop-results">
        <TileGridSkeleton />
      </div>
    </div>
  );
}

export function CartPageSkeleton({ label = "Loading your cart" }: { label?: string }) {
  return (
    <div className="court bag" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="wrap bag__top" aria-hidden="true">
        <span className="skel skel--line loading-shimmer" />
        <span className="skel skel--display loading-shimmer" />
        <div className="bag__grid">
          <div className="bag__lines">
            {[0, 1].map((index) => (
              <div key={index} className="bag-line">
                <span className="bag-line__media loading-shimmer" />
                <div className="bag-line__body">
                  <span className="skel skel--title loading-shimmer" />
                  <span className="skel skel--line loading-shimmer" />
                </div>
              </div>
            ))}
          </div>
          <span className="sum sum--skeleton loading-shimmer" />
        </div>
      </div>
    </div>
  );
}
