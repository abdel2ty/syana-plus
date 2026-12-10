'use client';
import { db, run, values } from '@/lib/db';
const MAIN = [['full_name','اسم العميل'],['phone','رقم الموبايل'],['device','الجهاز (مثال: Samsung A52)'],['complaint','المشكلة']];
const EXTRA = [['imei','IMEI'],['condition_in','حالة الجهاز'],['accessories','الملحقات']];
export default function New() {
  return <div className="cq"><h1>استلام جهاز</h1><form className="intake" onSubmit={async e => {
    const { full_name, phone, device, ...rest } = values(e);
    const [brand, ...model] = device.trim().split(/\s+/);
    const ticket = { ...rest, brand, model: model.join(' '), public_work: 'صيانة' };
    let { data: c, error } = await db.from('customers').select('id').eq('phone',phone).maybeSingle();
    if (error) return alert(error.message);
    if (!c) c = await run(db.from('customers').insert({full_name,phone}).select('id').single());
    if (!c) return;
    const t = await run(db.from('repair_tickets').insert({...ticket, customer_id:c.id}).select('id').single());
    if (t) location.href = '/tickets/'+t.id;
  }}>
    <div className="grp">{MAIN.map(([n,l]) => <label key={n}>{l}<input name={n} required inputMode={n==='phone'?'tel':undefined} autoComplete="off"/></label>)}</div>
    <details className="fold"><summary>تفاصيل إضافية (اختياري)</summary>{EXTRA.map(([n,l]) => <label key={n}>{l}<input name={n} autoComplete="off"/></label>)}</details>
    <button className="intake-go">استلام الجهاز</button></form></div>;
}
