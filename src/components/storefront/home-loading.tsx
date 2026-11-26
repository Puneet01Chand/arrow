import { ContentSkeleton } from './content-skeleton';
import '@/components/shared/loading-shimmer.css';
import './home-loading.css';
export function HomeLoading(){
  return <div className="home-loading" role="status" aria-busy="true"><span className="sr-only">Loading homepage collections</span><div aria-hidden="true">
    <div className="home-loading-hero"><div className="home-loading-art loading-shimmer"/><div className="home-loading-copy"><div className="home-loading-eyebrow loading-shimmer"/><div className="home-loading-headline loading-shimmer"/><div className="home-loading-line loading-shimmer"/><div className="home-loading-button loading-shimmer"/></div></div>
    <div className="container home-loading-section"><div className="home-loading-heading loading-shimmer"/><div className="home-loading-categories">{[0,1,2,3].map(index=><div key={index}><div className="home-loading-category loading-shimmer"/><div className="home-loading-line loading-shimmer"/></div>)}</div></div>
  </div><div className="container home-loading-section" aria-hidden="true"><ContentSkeleton label="Loading homepage products"/></div></div>;
}
