import { AR, num } from '@/lib/db';
// The whole queue as one plain list: your turn on top, then number, device, status.
export default function Queue({ rows, mine, save }: { rows: any[]; mine: string; save: (ref: string) => void; [k: string]: unknown }) {
  const me = rows.find(r => r.ref === mine);
  const waiting = rows.filter(r => r.turn != null).sort((a, b) => a.turn - b.turn), ready = rows.filter(r => r.turn == null);
  const list = (title: string, items: any[]) => !!items.length && <section><h2>{title} ({items.length})</h2><ul>{items.map(r =>
    <li key={r.ref}><button type="button" aria-pressed={r.ref === mine} onClick={() => save(r.ref === mine ? '' : r.ref)}>
      <b>{r.turn ?? '✓'}</b><bdi>{r.device}</bdi><small>إيصال {num(r)} · {AR[r.status]}</small></button></li>)}</ul></section>;
  return <div className="ql">
    {me ? <div className="ql-me"><small>{me.turn != null ? 'دورك رقم' : 'جهازك'}</small><strong>{me.turn ?? 'جاهز'}</strong><p><bdi>{me.device}</bdi> · {AR[me.status]}</p></div>
      : <p className="ql-hint">دوس على جهازك عشان تعرف دورك.</p>}
    {!rows.length && <p className="ql-hint">مفيش أجهزة دلوقتي.</p>}
    {list('في الدور', waiting)}{list('جاهزة للاستلام', ready)}
  </div>;
}
