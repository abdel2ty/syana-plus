'use client';
import { useState } from 'react';
import { db, run, values, useData, money, when } from '@/lib/db';
import { Loader } from '@/components/ui';

const r2 = (n: number) => Math.round(n * 100) / 100;
const pctText = (n: number) => String(r2(n));

// نسبة المحل من الربح (الربح = الإيراد - التكلفة المباشرة). تظهر للمالك فقط.
function ProfitSplit() {
  const [rules, reload] = useData(() => db.from('profit_sharing_rules').select('*').order('created_at', { ascending: false }));
  const [input, setInput] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [sample, setSample] = useState('1000');
  if (!rules?.length) return null;

  const current = r2(100 - Number(rules[0].technician_pct));
  const value = input ?? pctText(current);
  const shopPct = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(shopPct) && shopPct >= 0 && shopPct <= 100;
  const profit = Math.max(Number(sample) || 0, 0);
  const shopCut = valid ? r2(profit * shopPct / 100) : 0;

  return <section><h3>نسبة المحل من الربح</h3>
    <p>المحل حاليًا يأخذ <b>{pctText(current)}%</b> من ربح كل جهاز، ونصيبي <b>{pctText(100 - current)}%</b>.
      <br/><small>الربح = الإيراد − تكلفة القطع والمصاريف المباشرة للجهاز. الفاتورة تحسب النسبة تلقائيًا عند إصدارها.</small></p>
    <form className="fields" onSubmit={async e => {
      e.preventDefault();
      if (!valid) return;
      if (await run(db.rpc('set_profit_split', { p_shop_pct: shopPct, p_apply_open: applyOpen }))) { setInput(null); setApplyOpen(false); reload(); } }}>
      <label>نسبة المحل %<input type="number" inputMode="decimal" min="0" max="100" step="0.01" dir="ltr" value={value} onChange={e => setInput(e.target.value)} required/></label>
      <label>مثال: ربح جهاز بالجنيه<input type="number" inputMode="decimal" min="0" step="0.01" dir="ltr" value={sample} onChange={e => setSample(e.target.value)}/></label>
      <p style={{ gridColumn: '1/-1', margin: 0 }}>{valid
        ? <>من ربح {money(profit)}: المحل <b>{money(shopCut)}</b> | نصيبي <b>{money(profit - shopCut)}</b></>
        : 'اكتب نسبة بين 0 و 100'}</p>
      <label style={{ gridColumn: '1/-1', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <input type="checkbox" checked={applyOpen} onChange={e => setApplyOpen(e.target.checked)} style={{ minHeight: 0 }}/>
        طبّق النسبة الجديدة على الأجهزة المفتوحة التي لم تصدر فاتورتها أيضًا
      </label>
      <small style={{ gridColumn: '1/-1' }}>بدون هذا الاختيار تسري النسبة الجديدة على الأجهزة التي تُستلم من الآن. الفواتير المصدرة لا تتغير أبدًا.</small>
      <button disabled={!valid || shopPct === current && !applyOpen}>حفظ النسبة</button></form>
    {rules.length > 1 && <><h3>سجل التغييرات</h3>
      {rules.map((r: any) => <div className="row" key={r.id}><span>{when(r.created_at)}</span><span>المحل {pctText(100 - Number(r.technician_pct))}%</span><span>نصيبي {pctText(Number(r.technician_pct))}%</span></div>)}</>}
  </section>;
}

export default function Settings() {
  const [s, reload] = useData(() => db.from('shop_settings').select('*').single());
  if (!s) return <Loader/>;
  return <div className="set-page cq"><h1>الإعدادات</h1><div className="set-grid">
    <ProfitSplit/>
    <section><h3>بيانات التواصل</h3><form className="fields" onSubmit={async e => { const v = values(e);
      if (await run(db.from('shop_settings').update({ contact_name: v.name.trim(), whatsapp: v.phone.replace(/[\s-]/g, '') }).eq('id', true).select().single())) reload(); }}>
      <label>الاسم<input name="name" defaultValue={s.contact_name} required/></label>
      <label>رقم الواتساب<input name="phone" type="tel" dir="ltr" defaultValue={s.whatsapp} required/></label>
      <button>حفظ</button></form></section></div></div>;
}
