'use client';
import Link from 'next/link';
import { useState } from 'react';
import { LuLayoutDashboard, LuClipboardPlus, LuWrench, LuPackage, LuUsers, LuChartColumn, LuMessageCircle, LuBanknote, LuTrendingUp, LuTrendingDown, LuSmartphone, LuHandCoins, LuTriangleAlert, LuMinus } from 'react-icons/lu';
import { Loader, PageHero } from '@/components/ui';
import { TrendChart, Legend, Donut, HBars, compact, type Series } from '@/components/charts';
import { money, useData, AR, total, all, cairoDay, num } from '@/lib/db';
import { GROUPS, groupOf, NEXT } from '@/lib/stages';
import { RANGES, span, within, delta, bucket, weekdays, type Range } from '@/lib/analytics';

const ACTIONS = [['/tickets/new', 'استلام جهاز', LuClipboardPlus], ['/tickets', 'الصيانة', LuWrench], ['/parts', 'المخزن', LuPackage], ['/customers', 'العملاء', LuUsers], ['/reports', 'التقارير', LuChartColumn], ['/settings', 'الإعدادات', LuMessageCircle]] as const;
const MONEY: Series[] = [{ name: 'الإيراد', color: '#7cc0ea' }, { name: 'الربح', color: '#05649c' }];

function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <small className="delta flat"><LuMinus aria-hidden="true"/>مفيش مقارنة</small>;
  const Ic = pct >= 0 ? LuTrendingUp : LuTrendingDown;
  return <small className={'delta ' + (pct >= 0 ? 'up' : 'down')}><Ic aria-hidden="true"/>{Math.abs(pct)}% {pct >= 0 ? 'أعلى' : 'أقل'} عن الفترة اللي فاتت</small>;
}

export default function Dashboard() {
  const [range, setRange] = useState<Range>('30');
  const [t] = useData(() => all('repair_tickets', '*'));
  const [i] = useData(() => all('invoices', '*,repair_tickets(brand,model)'));
  const [p] = useData(() => all('payments', 'ticket_id,amount'));
  const [parts] = useData(() => all('parts', '*'));
  if (!t || !i || !p || !parts) return <Loader/>;

  const day = (d: string) => cairoDay(d);
  const first = [...i.map((x: any) => day(x.finalized_at)), ...t.map((x: any) => day(x.received_at))].sort()[0];
  const { from, to, prev } = span(range, first);
  const inv = i.filter((x: any) => within(day(x.finalized_at), from, to));
  const before = prev ? i.filter((x: any) => within(day(x.finalized_at), prev.from, prev.to)) : [];
  const rev = total(inv, 'revenue'), profit = total(inv, 'profit'), mine = total(inv, 'technician_share'), shop = total(inv, 'shop_share');
  const billed = new Set(i.map((x: any) => x.ticket_id));
  const debts = total(i, 'revenue') - total(p.filter((x: any) => billed.has(x.ticket_id)), 'amount');
  const open = t.filter((x: any) => !['delivered', 'cancelled'].includes(x.status)).sort((a: any, b: any) => a.priority - b.priority || Date.parse(a.received_at) - Date.parse(b.received_at));
  const late = open.filter((x: any) => x.expected_at && Date.parse(x.expected_at) < Date.now());
  const low = parts.filter((x: any) => x.qty <= x.min_qty);
  const intake = t.filter((x: any) => within(day(x.received_at), from, to));

  const money_by_time = bucket(inv, x => day(x.finalized_at), [x => Number(x.revenue), x => Number(x.profit)], from, to);
  const intake_by_time = bucket(intake, x => day(x.received_at), [() => 1], from, to);
  const by_day = weekdays(t, x => day(x.received_at), from, to);
  const brands: Record<string, any[]> = {};
  inv.forEach((x: any) => (brands[x.repair_tickets.brand.trim()] ||= []).push(x));
  const brandRows = Object.entries(brands).map(([n, a]) => ({ label: n, value: total(a, 'profit'), note: a.length + ' جهاز' })).sort((a, b) => b.value - a.value).slice(0, 6);
  const slices = GROUPS.map(g => ({ label: g.label, color: g.color, value: open.filter((x: any) => (g.statuses as readonly string[]).includes(x.status)).length }));
  const share = profit > 0 ? Math.round((mine / profit) * 100) : 0;

  const ready = open.filter((x: any) => x.status === 'ready').length, deciding = open.filter((x: any) => ['received','diagnosing','awaiting_approval'].includes(x.status)).length;
  const todo = [['/tickets?g=ready', ready, 'جاهز للتسليم', ready > 0], ['/tickets?g=check', deciding, 'محتاج فحص أو قرار', deciding > 0], ['/tickets?g=open', late.length, 'متأخر عن الموعد', late.length > 0], ['/parts', low.length, 'نواقص المخزن', low.length > 0]] as const;

  return <div className="dash">
    <PageHero plain icon={LuLayoutDashboard} title="اللوحة" sub={open.length ? open.length + ' جهاز مفتوح دلوقتي' : 'مفيش أجهزة مفتوحة'}><Link href="/tickets/new" className="btn"><LuClipboardPlus aria-hidden="true"/>استلام جهاز جديد</Link></PageHero>

    <div className="todo">{todo.map(([h, n, l, hot]) => <Link key={l} href={h} className={hot ? 'hot' : ''}><b>{n}</b><span>{l}</span></Link>)}</div>

    <div className="dash-grid">
    <section className="panel open-panel"><h3>الأجهزة المفتوحة ({open.length})</h3>{!open.length && <p>مفيش أجهزة مفتوحة.</p>}
      <div className="open-list">{open.map((x: any) => { const g = groupOf(x.status), isLate = x.expected_at && Date.parse(x.expected_at) < Date.now(), age = Math.floor((Date.now() - Date.parse(x.received_at)) / 864e5);
        return <Link className="oitem" key={x.id} href={'/tickets/' + x.id}><span className="num" style={{ background: g?.color + '33' }}>{num(x)}</span>
          <span><b><bdi>{x.brand} {x.model}</bdi></b><small>{isLate ? 'متأخر عن الموعد' : NEXT[x.status]}</small></span>
          <span className="st"><span className="chip" style={{ borderColor: g?.color }}><i style={{ background: g?.color }}/>{AR[x.status]}</span><small>{age ? `منذ ${age} يوم` : 'النهارده'}</small></span></Link>; })}</div></section>

    <div className="acct cq">
    <div className="dash-sub"><h2>الحسابات</h2><div className="seg" role="group" aria-label="الفترة">{RANGES.map(([k, n]) => <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)}>{n}</button>)}</div></div>
    <div className="kpis">
      <div className="kpi"><small>الإيراد</small><b>{money(rev)}</b><Delta pct={prev ? delta(rev, total(before, 'revenue')) : null}/></div>
      <div className="kpi"><small>الربح</small><b>{money(profit)}</b><Delta pct={prev ? delta(profit, total(before, 'profit')) : null}/></div>
      <div className="kpi"><small>نصيبي</small><b>{money(mine)}</b><small className="delta flat">نصيب المحل {money(shop)}</small></div>
      <div className="kpi"><small>مديونيات العملاء</small><b>{money(debts)}</b><small className="delta flat">كل الفترات</small></div>
    </div>

    <div className="panels">
      <section className="panel span2"><h3>الإيراد والربح</h3><Legend series={MONEY}/><TrendChart data={money_by_time} series={MONEY} unit="ج.م"/></section>
      <section className="panel"><h3>الأجهزة المفتوحة حسب المرحلة</h3><Donut slices={slices} center="جهاز مفتوح"/></section>
      <section className="panel span2"><h3>أجهزة مستلمة ({intake.length})</h3>
        <TrendChart data={intake_by_time} series={[{ name: 'أجهزة مستلمة', color: '#0668a3', fmt: (n: number) => String(n) }]} kind="area" height={200}/></section>
      <section className="panel"><h3>الربح حسب الشركة</h3><HBars rows={brandRows} color="#0668a3" format={compact}/></section>
      <section className="panel"><h3>أكتر أيام بنستلم فيها</h3><TrendChart data={by_day} series={[{ name: 'أجهزة', color: '#3d9bd6', fmt: (n: number) => String(n) }]} height={190} gap={40}/></section>
      {low.length > 0 && <section className="panel"><h3>نواقص المخزن</h3>{low.map((x: any) => <p key={x.id} className="low"><LuTriangleAlert aria-hidden="true"/><bdi>{x.name}</bdi>: المتاح <bdi>{x.qty}</bdi></p>)}</section>}
    </div>
    </div>
    </div>
  </div>;
}
