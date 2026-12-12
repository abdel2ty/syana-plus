'use client';
import { useRef, useState } from 'react';
import { db, run, values, useData, money, all, total, cairoDay } from '@/lib/db';
import { Loader, PageHero } from '@/components/ui';
import { LuChartColumn } from 'react-icons/lu';
import { TrendChart, Legend, HBars, compact, type Series } from '@/components/charts';
import { bucket } from '@/lib/analytics';
const MONEY: Series[] = [{ name: 'الإيراد', color: '#7cc0ea' }, { name: 'الربح', color: '#05649c' }];
export default function Reports() {
  const [from,setFrom] = useState(cairoDay(Date.now()).slice(0,8)+'01'), [to,setTo] = useState(cairoDay(Date.now()));
  const [inv] = useData(() => all('invoices','*,repair_tickets(ref,brand,model)'));
  const [pay] = useData(() => all('payments'));
  const [set,reload] = useData(() => all('settlements'));
  const key = useRef<string>(null);
  if (!inv || !pay || !set) return <Loader/>;
  const within = (d:string) => cairoDay(d) >= from && cairoDay(d) <= to;
  const list = inv.filter((x:any) => within(x.finalized_at));
  const brands: Record<string,any[]> = {};
  list.forEach((x:any) => (brands[x.repair_tickets.brand.trim()] ||= []).push(x));
  const stats = [['الإيراد',total(list,'revenue')],['التكلفة المباشرة',total(list,'direct_cost')],['الربح',total(list,'profit')],['نصيبي',total(list,'technician_share')],['نصيب المحل',total(list,'shop_share')],['التحصيل النقدي',total(pay.filter((x:any)=>within(x.created_at)),'amount')],['متوسط ربح الجهاز',list.length ? total(list,'profit')/list.length : 0]];
  const csv = () => { const safe = (v:any) => '"' + (typeof v==='string' && /^[=+\-@]/.test(v) ? "'" : '') + String(v).replace(/"/g,'""') + '"';
    const rows = [['الإيصال','الجهاز','التاريخ','الإيراد','التكلفة','الربح','نصيبي','المحل'], ...list.map((x:any)=>[x.repair_tickets.ref, x.repair_tickets.brand+' '+x.repair_tickets.model, cairoDay(x.finalized_at), x.revenue, x.direct_cost, x.profit, x.technician_share, x.shop_share])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(',')).join('\n')],{type:'text/csv'})); a.download = `report-${from}-${to}.csv`; a.click(); };
  return <div className="rpt cq"><PageHero plain icon={LuChartColumn} title="التقارير والحسابات" sub="اختار الفترة وشوف الإيراد والربح."/>
    <section><form className="rpt-filter" onSubmit={e=>e.preventDefault()}><label>من<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>إلى<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button type="button" onClick={csv}>تحميل كشف الحسابات</button></form></section>
    <div className="grid">{stats.map(([n,v]:any) => <section key={n}>{n}<h2><bdi>{money(v)}</bdi></h2></section>)}<section>أجهزة مفوترة<h2>{list.length}</h2></section></div>
    <div className="panels"><section className="panel span2"><h3>الإيراد والربح في الفترة</h3><Legend series={MONEY}/>
      <TrendChart data={bucket(list, (x:any)=>cairoDay(x.finalized_at), [(x:any)=>Number(x.revenue),(x:any)=>Number(x.profit)], from, to)} series={MONEY} unit="ج.م"/></section>
      <section className="panel"><h3>الربح حسب الشركة</h3><HBars color="#0668a3" format={compact} rows={Object.entries(brands).map(([n,a])=>({label:n,value:total(a,'profit'),note:a.length+' جهاز'})).sort((a,b)=>b.value-a.value).slice(0,6)}/></section></div>
    <div className="rpt-bottom"><section><h3>حسابي مع المحل (كل الفترات)</h3><p>مستحق <bdi>{money(total(inv,'technician_share'))}</bdi> | استلمت <bdi>{money(total(set,'amount'))}</bdi> | <b>الباقي <bdi>{money(total(inv,'technician_share')-total(set,'amount'))}</bdi></b></p>
      <form onSubmit={async e => { const f = e.currentTarget, v = values(e); const { data } = await db.auth.getUser(); key.current ||= crypto.randomUUID();
        if (await run(db.from('settlements').insert({technician_id:data.user.id, amount:Number(v.amount), idempotency_key:key.current}))) { key.current = null; f.reset(); reload(); } }}>
        <input name="amount" type="number" step="0.01" placeholder="مبلغ استلمته من المحل" required/><button>تسجيل</button></form></section>
    <section><h3>الربح حسب الشركة</h3>{Object.entries(brands).sort((a,b)=>total(b[1],'profit')-total(a[1],'profit')).map(([n,a]) => <div className="row" key={n}><b>{n}</b><span>{a.length} جهاز</span><span><bdi>{money(total(a,'profit'))}</bdi></span></div>)}</section></div></div>;
}
