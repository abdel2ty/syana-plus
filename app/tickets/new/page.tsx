'use client';
import { db, run, values } from '@/lib/db';
const GROUPS: [string, [string, string, boolean][]][] = [
  ['العميل', [['full_name','اسم العميل',true],['phone','رقم الموبايل',true]]],
  ['الجهاز', [['brand','الشركة',true],['model','الموديل',true],['imei','IMEI',false]]],
  ['الشكوى والحالة', [['complaint','شكوى العميل',true],['public_work','العمل المطلوب (يظهر للعامة)',true],['condition_in','حالة الجهاز',false],['accessories','الملحقات',false]]],
];
export default function New() {
  return <div className="cq"><h1>استلام جهاز</h1><form className="intake" onSubmit={async e => {
    const { full_name, phone, ...ticket } = values(e);
    let { data: c, error } = await db.from('customers').select('id').eq('phone',phone).maybeSingle();
    if (error) return alert(error.message);
    if (!c) c = await run(db.from('customers').insert({full_name,phone}).select('id').single());
    if (!c) return;
    const t = await run(db.from('repair_tickets').insert({...ticket, customer_id:c.id}).select('id').single());
    if (t) location.href = '/tickets/'+t.id;
  }}>
    {GROUPS.map(([title, fields]) => <fieldset key={title} className="grp"><legend>{title}</legend>
      {fields.map(([n,l,req]) => <label key={n}>{l}{req ? '' : ' (اختياري)'}<input name={n} required={req} inputMode={n==='phone'?'tel':undefined} autoComplete="off"/></label>)}</fieldset>)}
    <button className="intake-go">حفظ التذكرة</button></form></div>;
}
