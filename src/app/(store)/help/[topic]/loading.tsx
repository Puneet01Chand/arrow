import "@/components/shared/loading-shimmer.css";

export default function Loading() {
  return (
    <main id="main-content" className="court page" role="status" aria-busy="true">
      <span className="sr-only">Loading help</span>
      <div className="wrap page-hero" aria-hidden="true">
        <span className="skel skel--line loading-shimmer" />
        <span className="skel skel--display loading-shimmer" />
        <span className="skel skel--para loading-shimmer" />
      </div>
    </main>
  );
}
