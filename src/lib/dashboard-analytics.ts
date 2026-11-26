import type { DemoOrder } from '../types/local-store';
const dayMs=86_400_000, indiaOffset=19_800_000;
export function storeOrders(orders:DemoOrder[]) {
  return orders.filter(order=>!order.id.startsWith('DEMO-')&&!/^Sample customer/i.test(order.customer));
}
export function deliveredRevenue(orders:DemoOrder[],days:number,includeTest=false,now=Date.now()) {
  const length=[7,30,90].includes(days)?days:30;
  const today=Math.floor((now+indiaOffset)/dayMs)*dayMs-indiaOffset;
  const start=today-(length-1)*dayMs;
  const buckets=Array.from({length},(_,index)=>({date:new Date(start+index*dayMs+indiaOffset).toISOString().slice(0,10),total:0}));
  let total=0,previous=0;
  for(const order of storeOrders(orders)) {
    if(order.status!=='Delivered'||order.payment?.status!=='captured'||!order.payment.cartFinalized||order.payment.issue||(!includeTest&&order.payment.mode==='test'))continue;
    const time=Date.parse(order.createdAt);
    if(!Number.isFinite(time)||time>now||!Number.isFinite(order.total))continue;
    const index=Math.floor((time-start)/dayMs);
    if(index>=0&&index<length){buckets[index].total+=order.total;total+=order.total;}
    else if(index>=-length&&index<0)previous+=order.total;
  }
  return {buckets:buckets.map(bucket=>({...bucket,total:Math.round(bucket.total*100)/100})),total:Math.round(total*100)/100,previous:Math.round(previous*100)/100,change:previous>0?Math.round((total-previous)/previous*1000)/10:null};
}
