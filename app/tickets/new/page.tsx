'use client';
import { db, run, values } from '@/lib/db';
export default function New() {
  return <section><h1>استلام جهاز</h1><form className="fields" onSubmit={async e => {
    const { full_name, phone, ...ticket } = values(e);
    let { data: c, error } = await db.from('customers').select('id').eq('phone',phone).maybeSingle();
    if (error) return alert(error.message);
    if (!c) c = await run(db.from('customers').insert({full_name,phone}).select('id').single());
    if (!c) return;
    const t = await run(db.from('repair_tickets').insert({...ticket, customer_id:c.id}).select('id').single());
    if (t) location.href = '/tickets/'+t.id;
  }}>
    {[['full_name','اسم العميل',1],['phone','رقم الموبايل',1],['brand','الشركة',1],['model','الموديل',1],['complaint','شكوى العميل',1],['public_work','العمل المطلوب (يظهر للعامة)',1],['imei','IMEI',0],['condition_in','حالة الجهاز',0],['accessories','الملحقات',0]].map(([n,l,req]:any) =>
      <label key={n}>{l}{req ? '' : ' (اختياري)'}<input name={n} required={!!req} inputMode={n==='phone'?'tel':undefined}/></label>)}
    <button>حفظ التذكرة</button></form></section>;
}
