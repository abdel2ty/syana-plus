'use client';
import { LuPackage } from 'react-icons/lu';
import { PageHero } from '@/components/ui';
import { db, run, values, useData, money } from '@/lib/db';
export default function Parts() {
  const [parts,reload] = useData(() => db.from('parts').select('*').order('name'));
  return <div className="parts-page cq"><PageHero plain icon={LuPackage} title="المخزن" sub={parts ? parts.length + ' صنف' : undefined}/><section className="newpart"><h3>قطعة جديدة</h3><form onSubmit={async e=>{const f=e.currentTarget; if (await run(db.from('parts').insert(values(e)))) {f.reset(); reload();}}}>
    <input name="sku" placeholder="الكود" required/><input name="name" placeholder="الاسم" required/><input name="min_qty" type="number" min="0" placeholder="حد التنبيه" defaultValue="0"/><button>إضافة</button></form></section>
    <div className="parts-grid">{parts?.map((p:any) => <section key={p.id} className="part-card"><b><bdi>{p.name}</bdi></b> الكمية <bdi>{p.qty}</bdi>، متوسط التكلفة <bdi>{money(p.avg_cost)}</bdi> {p.qty<=p.min_qty && <b>(مخزون منخفض)</b>}
      <form onSubmit={async e=>{const f=e.currentTarget, v=values(e); if (await run(db.rpc('move_stock',{p_part:p.id,p_kind:'purchase',p_qty:Number(v.qty),p_unit_cost:Number(v.cost),p_key:crypto.randomUUID()}))) {f.reset(); reload();}}}>
        <input name="qty" type="number" min="1" placeholder="كمية الشراء" required/><input name="cost" type="number" min="0" step="0.01" placeholder="سعر الوحدة" required/><button>شراء</button></form></section>)}</div></div>;
}
