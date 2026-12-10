'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { Loader, Steps } from '@/components/ui';
import { db, run, values, useData, money, when, AR, wa, iso } from '@/lib/db';
import { groupOf, NEXT } from '@/lib/stages';

const CANCELABLE = ['received','diagnosing','awaiting_approval','queued','awaiting_parts'];
export default function Ticket() {
  const id = useParams().id as string;
  const payKey = useRef<string|null>(null), partKey = useRef<string|null>(null);
  const [t,reload] = useData(() => db.from('repair_tickets').select('*,customers(*),quotations(*),invoices(*),payments(*),status_history(*)').eq('id',id).single(),[id]);
  const [next] = useData(() => db.from('status_transitions').select('*'));
  const [parts] = useData(() => db.from('parts').select('*').order('name'));
  const [busy,setBusy] = useState(false), [sure,setSure] = useState(false);
  if (!t) return <Loader/>;
  const s: string = t.status, g = groupOf(s);
  const q = [...t.quotations].sort((a:any,b:any)=>b.version-a.version)[0];
  const inv = Array.isArray(t.invoices) ? t.invoices[0] : t.invoices;
  const paid = t.payments.reduce((n:number,p:any)=>n+Math.round(p.amount*100),0)/100;
  const due = inv ? Number(inv.revenue) : q?.status==='approved' ? Number(q.amount) : null;
  const left = due==null ? null : Math.round((due-paid)*100)/100;
  const link = `${location.origin}/track?ref=${t.ref}&token=${t.tracking_token}`;
  const act = async (x:PromiseLike<any>) => { setBusy(true); const ok = await run(x); setBusy(false); if (ok) reload(); return ok; };
  const go = (...to:string[]) => async () => { for (const x of to) if (!(await act(db.rpc('change_status',{p_ticket:id,p_to:x})))) return; };
  const pay = async (amount:number) => { payKey.current ||= crypto.randomUUID(); if (await act(db.rpc('record_payment',{p_ticket:id,p_amount:amount,p_method:'cash',p_key:payKey.current}))) payKey.current = null; };
  const quote = (label:string, then?:string) => <form className="inline" onSubmit={async e=>{ const v=values(e);
    if (await act(db.from('quotations').insert({ticket_id:id,version:(q?.version||0)+1,amount:v.amount})) && then) await act(db.rpc('change_status',{p_ticket:id,p_to:then})); }}>
    <input name="amount" type="number" min="0" step="0.01" inputMode="decimal" placeholder="السعر النهائي للعميل" required/><button disabled={busy}>{label}</button></form>;
  const B = (label:string, fn:()=>void, cls='') => <button className={cls} disabled={busy} onClick={fn}>{label}</button>;

  // The one thing to do now, per status.
  let title = NEXT[s], hint = '', body: React.ReactNode = null;
  if (s==='received') { hint = 'الجهاز لسه متفحصش.'; body = B('ابدأ الفحص', go('diagnosing')); }
  else if (s==='diagnosing') { hint = 'بعد الفحص، اكتب السعر وهيتبعت للعميل للموافقة.'; body = quote('حفظ السعر وإرساله للموافقة','awaiting_approval'); }
  else if (s==='awaiting_approval') {
    if (q?.status==='pending') { hint = `السعر المعروض ${money(q.amount)}. اسأل العميل أو ابعتله الرابط.`; body = <div className="btns">
      {B('العميل وافق', ()=>act(db.rpc('decide_quote',{p_quote:q.id,p_approve:true})))}{B('العميل رفض', ()=>act(db.rpc('decide_quote',{p_quote:q.id,p_approve:false})),'ghost')}
      <button className="ghost" onClick={()=>open(wa(t.customers.phone, `أهلاً ${iso(t.customers.full_name)}، سعر إصلاح ${iso(t.brand+' '+t.model)} هو ${money(q.amount)}. للموافقة أو الرفض:\n${link}`))}>ابعت السعر واتساب</button></div>; }
    else { hint = 'السعر اترفض أو مفيش سعر. اكتب سعر جديد أو الغِ الجهاز.'; body = quote('إضافة سعر جديد'); } }
  else if (s==='queued') { hint = 'السعر متوافق عليه. جاهز تبدأ.'; body = <div className="btns">{B('ابدأ الإصلاح', go('in_progress'))}{B('مستني قطعة غيار', go('awaiting_parts'),'ghost')}</div>; }
  else if (s==='awaiting_parts') { hint = 'أول ما القطعة توصل كمّل.'; body = B('القطعة وصلت، ابدأ الإصلاح', go('queued','in_progress')); }
  else if (s==='in_progress') { hint = 'اصرف القطع المستخدمة من «القطع» تحت، وبعدين خلّص.'; body = <div className="btns">{B('خلّصت الإصلاح، ابدأ الاختبار', go('testing'))}{B('محتاج قطعة', go('awaiting_parts'),'ghost')}</div>; }
  else if (s==='testing') { hint = 'اختبر الجهاز كويس قبل التسليم.'; body = <div className="btns">{B('الاختبار تمام، الجهاز جاهز', go('ready'))}{B('رجوع للإصلاح', go('in_progress'),'ghost')}</div>; }
  else if (s==='ready') {
    if (!inv) { hint = 'اصدر الفاتورة عشان تتحسب الأرباح ويتسجل الدفع.'; body = B('إصدار الفاتورة', ()=>act(db.rpc('finalize_invoice',{p_ticket:id}))); }
    else if (left! > 0) { hint = `المطلوب ${money(inv.revenue)}، مدفوع ${money(paid)}.`; body = <div className="btns">{B(`استلمت ${money(left)}`, ()=>pay(left!))}{B(`سلّم والمتبقي ${money(left)} عليه`, go('delivered'),'ghost')}</div>; }
    else { hint = 'الفلوس اتسلمت بالكامل.'; body = B('تسليم الجهاز للعميل', go('delivered')); } }
  else { hint = s==='delivered' ? 'الجهاز اتسلم للعميل.' : 'الجهاز ملغي.'; }

  return <><div className="receipt"><h1>إيصال استلام <bdi dir="ltr">{t.ref}</bdi></h1>
      {[['التاريخ',when(t.received_at)],['العميل',t.customers.full_name+' - '+t.customers.phone],['الجهاز',t.brand+' '+t.model],['IMEI',t.imei],['الشكوى',t.complaint],['الحالة عند الاستلام',t.condition_in],['الملحقات',t.accessories],['السعر',q ? money(q.amount) : 'بعد الفحص'],['المدفوع',money(paid)]].map(([k,v])=><p key={k}><b>{k}: </b>{v||'-'}</p>)}<p>توقيع العميل: ........................</p></div>

    <div className="tk cq">
      <Link href="/tickets" className="back">← كل الأجهزة</Link>
      <div className="tk-head"><div><h1><bdi>{t.brand} {t.model}</bdi></h1><p><bdi dir="ltr">{t.ref}</bdi> · <bdi>{t.customers.full_name}</bdi> · <a href={'tel:'+t.customers.phone}><bdi dir="ltr">{t.customers.phone}</bdi></a></p><p className="cmp">{t.complaint}</p></div>
        <span className="chip" style={{ borderColor: g?.color }}><i style={{ background: g?.color }}/>{AR[s]}</span></div>
      <Steps status={s}/>

      <div className="tk-cols"><div className="tk-main">
      <section className="next"><small>الخطوة الجاية</small><h2>{title}</h2>{hint && <p>{hint}</p>}{body}
        {CANCELABLE.includes(s) && <button className="link danger" onClick={()=> sure ? go('cancelled')() : setSure(true)}>{sure ? 'متأكد؟ اضغط تاني للإلغاء' : 'إلغاء الجهاز'}</button>}</section>

      <div className="tk-tools">
        <button onClick={()=>open(wa(t.customers.phone, `أهلاً ${iso(t.customers.full_name)}، جهازك ${iso(t.brand+' '+t.model)} (${iso(t.ref)}) حالته: ${AR[s]}\n${link}`))}>إرسال الحالة واتساب</button>
        <button className="ghost" onClick={()=>navigator.clipboard?.writeText(link).then(()=>run(Promise.resolve({data:true})))}>نسخ رابط المتابعة</button>
        <button className="ghost" onClick={()=>print()}>طباعة الإيصال</button></div>
      </div><div className="tk-side">

      {!inv && ['queued','in_progress','testing','awaiting_parts'].includes(s) && <details className="fold" open={s==='in_progress'}><summary>صرف قطعة غيار</summary>
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); partKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('move_stock',{p_part:v.part,p_kind:'consume',p_qty:Number(v.qty),p_key:partKey.current,p_ticket:id}))) { partKey.current=null; f.reset(); }}}>
          <select name="part" required>{parts?.map((p:any)=><option key={p.id} value={p.id}>{p.name} (متاح {p.qty})</option>)}</select><input name="qty" type="number" min="1" defaultValue="1"/><button>صرف</button></form></details>}

      <details className="fold"><summary>الفلوس والفاتورة</summary>
        <p>{q ? <>السعر <b>{money(q.amount)}</b> ({AR[q.status]})</> : 'لا يوجد سعر بعد'} · مدفوع <b>{money(paid)}</b>{left!=null && <> · متبقي <b>{money(left)}</b></>}</p>
        {inv && <p>الإيراد {money(inv.revenue)} | التكلفة {money(inv.direct_cost)} | نصيبي {money(inv.technician_share)} | المحل {money(inv.shop_share)}</p>}
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); payKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('record_payment',{p_ticket:id,p_amount:Number(v.amount),p_method:'cash',p_key:payKey.current}))) { payKey.current=null; f.reset(); }}}>
          <input name="amount" type="number" step="0.01" inputMode="decimal" placeholder="دفعة نقدية (بالسالب للاسترداد)" required/><button className="ghost">تسجيل دفعة</button></form>
        {!inv && q && s!=='diagnosing' && <>{quote('تعديل السعر (سعر جديد)')}</>}</details>

      <details className="fold"><summary>ما يظهر للعميل في التتبع</summary>
        <form className="inline" onSubmit={e=>{const v=values(e); act(db.from('repair_tickets').update({public_work:v.w}).eq('id',id));}}><input name="w" defaultValue={t.public_work||''} required/><button>حفظ</button></form></details>

      <details className="fold"><summary>السجل وتغيير الحالة يدويًا</summary>
        {[...t.status_history].sort((a:any,b:any)=>a.id-b.id).map((h:any)=><div key={h.id} className="logrow"><span>{AR[h.to_status]}</span><small>{when(h.changed_at)}</small></div>)}
        <div className="btns">{next?.filter((x:any)=>x.f===s).map((x:any) => <button key={x.t} className="ghost" disabled={busy} onClick={go(x.t)}>{AR[x.t]}</button>)}</div></details>
      </div></div>
    </div></>;
}
