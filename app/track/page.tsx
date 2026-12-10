'use client';
import { Loader, Logo, Steps } from '@/components/ui';
import { useEffect, useState } from 'react';
import { db, run, money, when, AR } from '@/lib/db';
export default function Track() {
  const [t,set] = useState<any>(undefined);
  const args = () => new URLSearchParams(location.search);
  const load = async () => { const { data } = await db.rpc('track_repair',{p_ref:args().get('ref'),p_token:args().get('token')}); set(data); };
  useEffect(() => { load(); }, []);
  if (t===undefined) return <Loader/>;
  if (!t) return <section className="trk"><p>تعذر عرض التذكرة. تأكد من رابط المتابعة.</p></section>;
  const decide = async (a:boolean) => { if (await run(db.rpc('decide_quote',{p_quote:t.quotation.id,p_approve:a,p_token:args().get('token')}))) load(); };
  const ask = t.status==='awaiting_approval' && t.quotation?.status==='pending';
  const say: Record<string,string> = {received:'استلمنا جهازك',diagnosing:'بنفحص جهازك',awaiting_approval:ask?'محتاجين موافقتك':'تم تسجيل ردك',queued:'جهازك في الدور',awaiting_parts:'مستنيين قطعة الغيار',in_progress:'جهازك بيتصلح',testing:'بنجرّب جهازك',ready:'جهازك جاهز، تعالى استلمه',delivered:'تم التسليم',cancelled:'الطلب ملغي'};
  return <section className="trk"><div className="trk-main"><Logo/>
    <div className="hero"><small><bdi>{t.device}</bdi> · <bdi dir="ltr">{t.ref}</bdi></small><h1>{say[t.status]}</h1>{t.quotation && <p>السعر <b>{money(t.quotation.amount)}</b></p>}</div>
    <Steps status={t.status}/>
    {ask && <div className="trk-btns"><button onClick={()=>decide(true)}>موافق على السعر</button><button className="ghost" onClick={()=>decide(false)}>مش موافق</button></div>}</div>
    <details className="trk-log"><summary>تفاصيل أكتر</summary>{t.timeline.map((h:any,i:number)=><div key={i} className="logrow"><span>{AR[h.status]}</span><small><bdi>{when(h.at)}</bdi></small></div>)}</details></section>;
}
