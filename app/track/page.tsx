'use client';
import Link from 'next/link';
import { Loader, Logo } from '@/components/ui';
import { Rail } from '@/components/Queue';
import { useEffect, useState } from 'react';
import { db, run, money, when, AR, num } from '@/lib/db';
export default function Track() {
  const [t,set] = useState<any>(undefined);
  const args = () => new URLSearchParams(location.search);
  const [row,setRow] = useState<any>(null);
  const load = async () => {
    const { data } = await db.rpc('track_repair',{p_ref:args().get('ref'),p_token:args().get('token')}); set(data);
    // Remember this device, so the home page queue opens on it, and find our place in the line.
    if (data?.ref) { try { localStorage.setItem('myRef', data.ref); } catch {} const q = await db.rpc('public_queue'); setRow(q.data?.find((r:any) => r.ref===data.ref) ?? null); }
  };
  useEffect(() => { load(); const id = setInterval(() => { if (!document.hidden) load(); }, 20000); const back = () => { if (!document.hidden) load(); }; document.addEventListener('visibilitychange',back); return () => { clearInterval(id); document.removeEventListener('visibilitychange',back); }; }, []);
  if (t===undefined) return <Loader/>;
  if (!t) return <section className="trk"><p>مش عارفين نفتح الصفحة، اتأكد من اللينك.</p></section>;
  const decide = async (a:boolean) => { if (await run(db.rpc('decide_quote',{p_quote:t.quotation.id,p_approve:a,p_token:args().get('token')}))) load(); };
  const ask = t.status==='awaiting_approval' && t.quotation?.status==='pending';
  const say: Record<string,string> = {received:'استلمنا جهازك',diagnosing:'بنفحص جهازك',awaiting_approval:ask?'محتاجين موافقتك':'تم تسجيل ردك',queued:'جهازك في الدور',awaiting_parts:'مستنيين قطعة الغيار',in_progress:'جهازك بيتصلح',testing:'بنجرّب جهازك',ready:'جهازك جاهز، تعالى استلمه',delivered:'اتسلّم',cancelled:'الطلب ملغي'};
  return <section className="trk"><div className="trk-main"><Logo/>
    <div className="hero"><small><bdi>{t.device}</bdi> · إيصال {num(t)}</small><h1>{say[t.status]}</h1>{t.quotation && <p>السعر <b>{money(t.quotation.amount)}</b></p>}</div>
    <Rail status={t.status}/>
    {row?.turn!=null && <Link href="/?tab=queue" className="trk-q"><span><small>دورك في الطابور</small><b>{row.turn===1 ? 'جهازك هو الجاي' : `قدامك ${row.turn-1} ${row.turn===2?'جهاز':'أجهزة'}`}</b></span><span className="go">شوف الطابور ←</span></Link>}
    {ask && <div className="trk-btns"><button onClick={()=>decide(true)}>موافق على السعر</button><button className="ghost" onClick={()=>decide(false)}>مش موافق</button></div>}</div>
    <details className="trk-log"><summary>تفاصيل أكتر</summary>{t.timeline.map((h:any,i:number)=><div key={i} className="logrow"><span>{AR[h.status]}</span><small><bdi>{when(h.at)}</bdi></small></div>)}</details></section>;
}
