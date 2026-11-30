"use client";
import { useId, useState } from 'react';
import { ChartNoAxesColumnIncreasing, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { deliveredRevenue } from '@/lib/dashboard-analytics';
import { formatPrice } from '@/lib/utils';
import type { DemoOrder } from '@/types/local-store';
const compact=(value:number)=>value>=100000?`${+(value/100000).toFixed(1)}L`:value>=1000?`${+(value/1000).toFixed(1)}K`:`${+value.toFixed(1)}`;
export function DashboardRevenue({orders,ready}:{orders:DemoOrder[];ready:boolean}) {
  const [days,setDays]=useState(30);
  const id=useId().replace(/:/g,'');
  const data=deliveredRevenue(orders,days);
  const width=480,height=340,left=49,right=14,top=20,bottom=37;
  const plotWidth=width-left-right,plotHeight=height-top-bottom;
  const peak=Math.max(...data.buckets.map(point=>point.total),0);
  const magnitude=10**Math.floor(Math.log10(Math.max(peak,1)));
  const ceiling=peak>0?Math.ceil(peak/magnitude)*magnitude:1000;
  const points=data.buckets.map((point,index)=>({x:left+index/(data.buckets.length-1)*plotWidth,y:top+plotHeight-point.total/ceiling*plotHeight,...point}));
  const path=points.map((point,index)=>`${index?'L':'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
  const area=`${path} L${left+plotWidth},${top+plotHeight} L${left},${top+plotHeight} Z`;
  const trend=data.change!==null?`${data.change>0?'+':''}${data.change}%`:data.total>0?'New revenue':'No change';
  return <section className="neon-panel neon-revenue" aria-labelledby="revenue-heading">
    <div className="neon-chart-heading"><div><span className="neon-section-icon"><ChartNoAxesColumnIncreasing size={24}/></span><h2 id="revenue-heading">Orders Revenue</h2></div><label className="neon-period"><span className="sr-only">Revenue period</span><select value={days} onChange={event=>setDays(Number(event.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></label></div>
    <div className="neon-chart-total"><strong>{ready?formatPrice(data.total):'—'}</strong><span className={`neon-trend${data.change!==null&&data.change<0?' is-down':''}${data.total===0&&data.previous===0?' is-flat':''}`}>{data.change!==null&&data.change<0?<ArrowDownRight size={16}/>:<ArrowUpRight size={16}/>} {trend}</span></div>
    <p className="neon-chart-caption">Revenue from delivered, captured orders</p>
    <div className="neon-chart-plot">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`${id}-title ${id}-description`}>
        <title id={`${id}-title`}>{`Delivered order revenue over the last ${days} days`}</title><desc id={`${id}-description`}>{formatPrice(data.total)} total. Daily totals grouped by order date in India.</desc>
        <defs><linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2c8a5e" stopOpacity=".42"/><stop offset="100%" stopColor="#2c8a5e" stopOpacity="0"/></linearGradient></defs>
        {Array.from({length:5},(_,index)=>{const value=ceiling/4*index,y=top+plotHeight-index/4*plotHeight;return <g key={index}><line x1={left} x2={left+plotWidth} y1={y} y2={y} className="neon-chart-grid"/><text x={left-12} y={y+4} textAnchor="end" className="neon-chart-label">{compact(value)}</text></g>;})}
        <path d={area} fill={`url(#${id}-area)`}/><path d={path} fill="none" stroke="#3aa673" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
        {points.filter(point=>point.total>0).map(point=><circle key={point.date} cx={point.x} cy={point.y} r={4} fill="#d9ff3f" stroke="#070908" strokeWidth="2"><title>{`${point.date}: ${formatPrice(point.total)}`}</title></circle>)}
        {[0,.2,.4,.6,.8,1].map((part,index)=>{const point=points[Math.round(part*(points.length-1))];return <text key={index} x={point.x} y={height-9} textAnchor={index===0?'start':index===5?'end':'middle'} className="neon-chart-label">{new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(point.date+'T12:00:00+05:30'))}</text>;})}
      </svg>
      {ready&&data.total===0&&<p className="neon-chart-empty">No paid delivery revenue in this period.</p>}
    </div>
    <p className="neon-chart-footnote">By order date · Compared with the previous {days} days</p>
    <div className="sr-only"><table><caption>Daily delivered order totals in INR</caption><thead><tr><th>Date</th><th>Revenue</th></tr></thead><tbody>{data.buckets.map(point=><tr key={point.date}><td>{point.date}</td><td>{formatPrice(point.total)}</td></tr>)}</tbody></table></div>
  </section>;
}
