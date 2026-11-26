import '@/components/shared/loading-shimmer.css';
import './admin-loading.css';
export function AdminLoading({kind='dashboard',label='Loading workspace data'}:{kind?:'dashboard'|'table'|'cards'|'editor';label?:string}) {
  return <div className={`admin-loading admin-loading-${kind}`} role="status" aria-busy="true"><span className="sr-only">{label}</span><div aria-hidden="true"><div className="admin-loading-heading loading-shimmer"/><div className="admin-loading-description loading-shimmer"/>
    {kind==='dashboard'?<><div className="admin-loading-stat-grid">{[0,1,2,3].map(index=><div className="admin-loading-stat loading-shimmer" key={index}/>)}</div><div className="admin-loading-chart loading-shimmer"/></>:kind==='cards'?<div className="admin-loading-card-grid">{[0,1,2].map(index=><div className="admin-loading-card loading-shimmer" key={index}/>)}</div>:kind==='editor'?<div className="admin-loading-editor">{[0,1,2].map(index=><div className="admin-loading-field loading-shimmer" key={index}/>)}</div>:<><div className="admin-loading-filter-grid">{[0,1,2].map(index=><div className="admin-loading-filter loading-shimmer" key={index}/>)}</div><div className="admin-loading-table">{[0,1,2,3,4,5].map(index=><div className="admin-loading-row loading-shimmer" key={index}/>)}</div></>}
  </div></div>;
}

export function adminLoadingKind(pathname:string): 'dashboard'|'table'|'cards'|'editor' {
  return pathname==='/admin'?'dashboard':pathname==='/admin/customer-care'?'editor':/\/(?:categories|banners)$/.test(pathname)?'cards':'table';
}
