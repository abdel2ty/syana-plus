'use client';
import { Loader, Logo, Count, Steps } from '@/components/ui';
import { useEffect, useState } from 'react';
import { db, run, money, when, AR } from '@/lib/db';
export default function Track() {
  const [t,set] = useState<any>(undefined);
  const args = () => new URLSearchParams(location.search);
  const load = async () => { const { data } = await db.rpc('track_repair',{p_ref:args().get('ref'),p_token:args().get('token')}); set(data); };
  useEffect(() => { load(); }, []);
  if (t===undefined) return <Loader/>;
  if (!t) return <p>تعذر عرض التذكرة. تأكد من رابط المتابعة.</p>;
  const decide = async (a:boolean) => { if (await run(db.rpc('decide_quote',{p_quote:t.quotation.id,p_approve:a,p_token:args().get('token')}))) load(); };
  return <section><Logo/><h1><bdi dir="ltr">{t.ref}</bdi> · <bdi>{t.device}</bdi></h1><h2>{AR[t.status]}</h2><Steps status={t.status}/><p>الاستلام: <bdi>{when(t.received_at)}</bdi><br/>منذ <bdi>{Math.floor((Date.now()-Date.parse(t.received_at))/86400000)}</bdi> يوم</p>
    {t.quotation && <p>عرض السعر: <bdi>{money(t.quotation.amount)}</bdi>، المدفوع: <bdi>{money(t.paid)}</bdi></p>}
    {t.status==='awaiting_approval' && t.quotation?.status==='pending' && <><button onClick={()=>decide(true)}>أوافق</button> <button onClick={()=>decide(false)}>أرفض</button></>}
    {t.timeline.map((h:any,i:number)=><div key={i}>{AR[h.status]}: <bdi>{when(h.at)}</bdi></div>)}</section>;
}
