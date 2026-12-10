// Date-range and bucketing helpers shared by the dashboard and the reports page. All days are Cairo days ("YYYY-MM-DD").
import { cairoDay } from '@/lib/db';
import type { Point } from '@/components/charts';

const L = 'ar-EG-u-nu-latn';
export type Range = '7' | '30' | '90' | 'all';
export const RANGES: [Range, string][] = [['7', 'آخر ٧ أيام'], ['30', 'آخر ٣٠ يوم'], ['90', 'آخر ٣ شهور'], ['all', 'كل الفترات']];

export const addDays = (k: string, n: number) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const diffDays = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const dayLabel = (k: string) => new Date(k + 'T12:00:00Z').toLocaleDateString(L, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthLabel = (k: string, long = false) => new Date(k + '-15T12:00:00Z').toLocaleDateString(L, { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' });

export function span(range: Range, firstDay?: string) {
  const to = cairoDay(Date.now());
  if (range === 'all') return { from: firstDay && firstDay < to ? firstDay : addDays(to, -29), to, prev: null as null | { from: string; to: string } };
  const n = Number(range), from = addDays(to, -(n - 1));
  return { from, to, prev: { from: addDays(from, -n), to: addDays(from, -1) } };
}
export const within = (day: string, from: string, to: string) => day >= from && day <= to;
export const delta = (cur: number, prev: number | null) => prev === null || prev <= 0 ? null : Math.round(((cur - prev) / prev) * 100);

/** Group rows into day / week / month buckets (oldest first) and sum `vals` for each. */
export function bucket(rows: any[], dayOf: (r: any) => string, vals: ((r: any) => number)[], from: string, to: string): Point[] {
  const days = diffDays(from, to) + 1;
  const mode = days <= 31 ? 'day' : days <= 100 ? 'week' : 'month';
  const keys: { key: string; label: string; full: string }[] = [];
  if (mode === 'day') for (let i = 0; i < days; i++) { const k = addDays(from, i); keys.push({ key: k, label: dayLabel(k), full: dayLabel(k) }); }
  else if (mode === 'week') for (let i = 0; i * 7 < days; i++) { const a = addDays(from, i * 7), b = addDays(a, 6) > to ? to : addDays(a, 6); keys.push({ key: 'w' + i, label: dayLabel(a), full: dayLabel(a) + ' – ' + dayLabel(b) }); }
  else for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = addDays(m + '-28', 5).slice(0, 7)) keys.push({ key: m, label: monthLabel(m), full: monthLabel(m, true) });
  const keyOf = (d: string) => mode === 'day' ? d : mode === 'week' ? 'w' + Math.floor(diffDays(from, d) / 7) : d.slice(0, 7);
  const out = new Map(keys.map(k => [k.key, { label: k.label, full: k.full, v: vals.map(() => 0) }]));
  rows.forEach(r => { const d = dayOf(r); if (!within(d, from, to)) return; const b = out.get(keyOf(d)); if (b) vals.forEach((f, k) => { b.v[k] += f(r); }); });
  return [...out.values()].map(b => ({ ...b, v: b.v.map(x => Math.round(x * 100) / 100) }));
}

/** Counts per weekday, Saturday first (the Egyptian week). */
export function weekdays(rows: any[], dayOf: (r: any) => string, from: string, to: string): Point[] {
  const order = [6, 0, 1, 2, 3, 4, 5], cnt = [0, 0, 0, 0, 0, 0, 0];
  rows.forEach(r => { const d = dayOf(r); if (within(d, from, to)) cnt[new Date(d + 'T12:00:00Z').getUTCDay()]++; });
  return order.map(w => { const name = new Date(Date.UTC(2024, 0, 7 + w, 12)).toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'UTC' }); return { label: name, v: [cnt[w]] }; });
}
