'use client';
import { quoteMsg, statusMsg } from '@/lib/msgs';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { Loader, Steps } from '@/components/ui';
import { db, run, values, useData, money, when, AR, wa, iso, num } from '@/lib/db';
import { groupOf, NEXT } from '@/lib/stages';
import { okUrl, cld } from '@/lib/cloud';
import { toast } from '@/lib/fx';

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
  const price = quote('ابعت السعر للموافقة','awaiting_approval');
  const done = async (cash:boolean) => { if (!inv && !(await act(db.rpc('finalize_invoice',{p_ticket:id})))) return;
    if (cash && left! > 0) { payKey.current ||= crypto.randomUUID(); if (!(await act(db.rpc('record_payment',{p_ticket:id,p_amount:left,p_method:'cash',p_key:payKey.current})))) return; payKey.current = null; }
    await go('delivered')(); };
  if (s==='received' || s==='diagnosing') { title = 'افحص واكتب السعر'; body = <form className="inline" onSubmit={async e=>{ const v=values(e);
      if (s==='received' && !(await act(db.rpc('change_status',{p_ticket:id,p_to:'diagnosing'})))) return;
      if (await act(db.from('quotations').insert({ticket_id:id,version:(q?.version||0)+1,amount:v.amount}))) await go('awaiting_approval')(); }}>
      <input name="amount" type="number" min="0" step="0.01" inputMode="decimal" placeholder="السعر للعميل" required/><button disabled={busy}>حفظ السعر</button></form>; }
  else if (s==='awaiting_approval') {
    if (q?.status==='approved') { title = 'العميل وافق'; body = B('ابدأ الإصلاح', go('queued','in_progress')); }
    else if (q?.status==='pending') { title = 'مستني رد العميل'; hint = `السعر ${money(q.amount)}`; body = <div className="btns">
      <button onClick={()=>open(wa(t.customers.phone, quoteMsg(t.customers.full_name, t.brand+' '+t.model, q.amount, link)))}>ابعت واتساب</button>
      {B('وافق، ابدأ الإصلاح', async()=>{ if (await act(db.rpc('decide_quote',{p_quote:q.id,p_approve:true}))) await go('queued','in_progress')(); },'ghost')}
      {B('رفض', ()=>act(db.rpc('decide_quote',{p_quote:q.id,p_approve:false})),'ghost')}</div>; }
    else { title = 'العميل رفض'; hint = 'اكتب سعر جديد أو الغِ الجهاز.'; body = price; } }
  else if (s==='queued' || s==='awaiting_parts') { title = 'ابدأ الإصلاح'; body = B('ابدأ', s==='queued' ? go('in_progress') : go('queued','in_progress')); }
  else if (s==='in_progress' || s==='testing') { title = 'صلّح وجرّب الجهاز'; hint = 'لو استخدمت قطعة غيار سجلها الأول.';
    body = B('الجهاز جاهز', s==='testing' ? go('ready') : go('testing','ready')); }
  else if (s==='ready') { title = 'سلّم الجهاز'; hint = left! > 0 ? `المطلوب ${money(left)}` : 'مدفوع بالكامل';
    body = <div className="btns">{B(left! > 0 ? 'استلمت الفلوس وسلّمت' : 'سلّمت الجهاز', ()=>done(true))}{left! > 0 && B('سلّمت والفلوس عليه', ()=>done(false),'ghost')}</div>; }
  else { hint = s==='delivered' ? 'الجهاز اتسلم للعميل.' : 'الجهاز ملغي.'; }

  return <><div className="receipt"><h1>إيصال استلام رقم {num(t)}</h1>
      {[['التاريخ',when(t.received_at)],['العميل',t.customers.full_name+' - '+t.customers.phone],['الجهاز',t.brand+' '+t.model],['IMEI',t.imei],['الشكوى',t.complaint],['الحالة عند الاستلام',t.condition_in],['الملحقات',t.accessories],['السعر',q ? money(q.amount) : 'بعد الفحص'],['المدفوع',money(paid)]].map(([k,v])=><p key={k}><b>{k}: </b>{v||'-'}</p>)}<p>توقيع العميل: ........................</p></div>

    <div className="tk cq">
      <Link href="/tickets" className="back">← كل الأجهزة</Link>
      <div className="tk-head"><div><h1><bdi>{t.brand} {t.model}</bdi></h1><p>إيصال {num(t)} · <bdi>{t.customers.full_name}</bdi> · <a href={'tel:'+t.customers.phone}><bdi dir="ltr">{t.customers.phone}</bdi></a></p><p className="cmp">{t.complaint}</p></div>
        <span className="chip" style={{ borderColor: g?.color }}><i style={{ background: g?.color }}/>{AR[s]}</span></div>
      <Steps status={s}/>

      <div className="tk-cols"><div className="tk-main">
      <section className="next"><small>الخطوة الجاية</small><h2>{title}</h2>{hint && <p>{hint}</p>}{body}
        {CANCELABLE.includes(s) && <button className="link danger" onClick={()=> sure ? go('cancelled')() : setSure(true)}>{sure ? 'متأكد؟ اضغط تاني للإلغاء' : 'إلغاء الجهاز'}</button>}</section>

      <div className="tk-tools">
        <button onClick={()=>open(wa(t.customers.phone, statusMsg(t.customers.full_name, t.brand+' '+t.model, num(t), AR[s], link)))}>إرسال الحالة واتساب</button>
        <button className="ghost" onClick={()=>navigator.clipboard?.writeText(link).then(()=>run(Promise.resolve({data:true})))}>نسخ رابط المتابعة</button>
        <button className="ghost" onClick={()=>print()}>طباعة الإيصال</button></div>
      </div><div className="tk-side">

      {!inv && ['queued','in_progress','testing','awaiting_parts'].includes(s) && <details className="fold" open={s==='in_progress'}><summary>صرف قطعة غيار</summary>
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); partKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('move_stock',{p_part:v.part,p_kind:'consume',p_qty:Number(v.qty),p_key:partKey.current,p_ticket:id}))) { partKey.current=null; f.reset(); }}}>
          <select name="part" required>{parts?.map((p:any)=><option key={p.id} value={p.id}>{p.name} (متاح {p.qty})</option>)}</select><input name="qty" type="number" min="1" defaultValue="1"/><button>صرف</button></form></details>}

      <details className="fold"><summary>الفلوس والفاتورة</summary>
        <p>{q ? <>السعر <b>{money(q.amount)}</b> ({AR[q.status]})</> : 'لسه مفيش سعر'} · مدفوع <b>{money(paid)}</b>{left!=null && <> · متبقي <b>{money(left)}</b></>}</p>
        {inv && <p>الإيراد {money(inv.revenue)} | التكلفة {money(inv.direct_cost)} | نصيبي {money(inv.technician_share)} | المحل {money(inv.shop_share)}</p>}
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); payKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('record_payment',{p_ticket:id,p_amount:Number(v.amount),p_method:'cash',p_key:payKey.current}))) { payKey.current=null; f.reset(); }}}>
          <input name="amount" type="number" step="0.01" inputMode="decimal" placeholder="دفعة نقدية (بالسالب للاسترداد)" required/><button className="ghost">تسجيل دفعة</button></form>
        {!inv && q && s!=='diagnosing' && <>{quote('تعديل السعر (سعر جديد)')}</>}</details>

      <details className="fold"><summary>اللي العميل بيشوفه</summary>
        <form className="inline" onSubmit={e=>{const v=values(e); act(db.from('repair_tickets').update({public_work:v.w}).eq('id',id));}}><input name="w" defaultValue={t.public_work||''} required/><button>حفظ</button></form></details>

      <details className="fold"><summary>صور قبل وبعد (للعملاء)</summary>
        <p className="hint">ارفع الصور على Cloudinary وحط اللينك هنا. اللينك لازم يبدأ بـ https.</p>
        <form className="ba-form" onSubmit={e=>{ const v=values(e), b=(v.b||'').trim(), a=(v.a||'').trim(), show=v.show==='on';
          if ((b && !okUrl(b)) || (a && !okUrl(a))) { e.preventDefault(); toast('اللينك لازم يبدأ بـ https', false); return; }
          if (show && (!b || !a)) { toast('عشان يظهر للعملاء لازم صورة قبل وصورة بعد', false); return; }
          act(db.from('repair_tickets').update({photo_before:b||null,photo_after:a||null,work_done:(v.w||'').trim()||null,show_in_gallery:show}).eq('id',id)); }}>
          <label>رابط صورة قبل<input name="b" type="url" inputMode="url" dir="ltr" placeholder="https://res.cloudinary.com/…" defaultValue={t.photo_before||''}/></label>
          <label>رابط صورة بعد<input name="a" type="url" inputMode="url" dir="ltr" placeholder="https://res.cloudinary.com/…" defaultValue={t.photo_after||''}/></label>
          <div className="ba-prev">{[t.photo_before,t.photo_after].map((u:string|null,i:number)=>u && <img key={i} src={cld(u,300)} alt={i?'بعد':'قبل'} onError={e=>{e.currentTarget.style.visibility='hidden';}}/>)}</div>
          <label>اللي اتعمل في الجهاز (بيظهر للعميل)<input name="w" maxLength={140} placeholder="مثال: تغيير شاشة وتنضيف منفذ الشحن" defaultValue={t.work_done||''}/></label>
          <label className="chk"><input name="show" type="checkbox" defaultChecked={!!t.show_in_gallery}/>اعرضه للعملاء في «قبل وبعد»</label>
          <button disabled={busy}>حفظ</button></form></details>

      <details className="fold"><summary>السجل وتغيير الحالة بإيدك</summary>
        {[...t.status_history].sort((a:any,b:any)=>a.id-b.id).map((h:any)=><div key={h.id} className="logrow"><span>{AR[h.to_status]}</span><small>{when(h.changed_at)}</small></div>)}
        <div className="btns">{next?.filter((x:any)=>x.f===s).map((x:any) => <button key={x.t} className="ghost" disabled={busy} onClick={go(x.t)}>{AR[x.t]}</button>)}</div></details>
      </div></div>
    </div></>;
}
