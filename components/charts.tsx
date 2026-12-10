'use client';
// Small dependency-free SVG charts for the admin panel. RTL-aware: the oldest value sits on the right,
// the value axis on the right, and every chart has a hover/tap tooltip and a screen-reader table.
import { useEffect, useRef, useState } from 'react';

export const compact = (n: number) => Math.abs(n) >= 1000 ? (n / 1000).toFixed(Math.abs(n) >= 10000 ? 0 : 1).replace(/\.0$/, '') + ' ألف' : String(Math.round(n * 100) / 100);
const niceMax = (v: number) => { if (v <= 0) return 4; const q = v / 4, p = 10 ** Math.floor(Math.log10(q)), step = ([1, 2, 5, 10].find(f => f * p >= q) as number) * p; return step * 4; };

function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(640);
  useEffect(() => { const el = ref.current; if (!el) return; set(el.clientWidth || 640);
    const ro = new ResizeObserver(() => set(el.clientWidth || 640)); ro.observe(el); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}

export type Series = { name: string; color: string; fmt?: (n: number) => string };
export type Point = { label: string; full?: string; v: number[] };

/** Time-series: grouped bars (kind="bars") or a line with soft area (kind="area"). */
export function TrendChart({ data, series, kind = 'bars', height = 240, unit = '', gap = 56 }:
  { data: Point[]; series: Series[]; kind?: 'bars' | 'area'; height?: number; unit?: string; gap?: number }) {
  const [box, W] = useWidth(), [hi, setHi] = useState<number | null>(null);
  const pad = { t: 10, b: 26, l: 6, r: 46 }, pw = Math.max(W - pad.l - pad.r, 10), ph = height - pad.t - pad.b;
  const n = data.length, band = pw / Math.max(n, 1);
  const max = niceMax(Math.max(0, ...data.flatMap(d => d.v))), y = (v: number) => pad.t + ph - (v / max) * ph;
  const cx = (i: number) => W - pad.r - (i + .5) * band;
  const ticks = [0, .25, .5, .75, 1].map(f => max * f);
  const every = Math.max(1, Math.ceil(gap / band));
  const empty = !data.some(d => d.v.some(x => x > 0));
  const fmt = (s: Series, v: number) => (s.fmt ? s.fmt(v) : compact(v)) + (unit ? ' ' + unit : '');
  const bw = Math.max(2, Math.min(22, (band * .72) / series.length - 2));
  const top = (x: number, yy: number, w: number, h: number) => { const r = Math.min(4, w / 2, h); return `M${x},${yy + h}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + w - r}Q${x + w},${yy} ${x + w},${yy + r}V${yy + h}Z`; };
  const line = (k: number) => data.map((d, i) => `${i ? 'L' : 'M'}${cx(i)},${y(d.v[k])}`).join('');
  const tipLeft = hi === null ? 0 : Math.min(Math.max(cx(hi), 90), W - 90);
  return <div className="chart" ref={box}>
    <svg width={W} height={height} role="img" aria-label={series.map(s => s.name).join(' و ')} style={{ direction: 'ltr', width: W, height }} onPointerLeave={() => setHi(null)}>
      {ticks.map((t, k) => <g key={k}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className={k ? 'grid' : 'axis'}/>
        <text x={W - pad.r + 8} y={y(t) + 4} className="tick">{compact(t)}</text></g>)}
      {kind === 'area' && !empty && <>
        <path d={`${line(0)}L${cx(n - 1)},${y(0)}L${cx(0)},${y(0)}Z`} fill={series[0].color} opacity=".12"/>
        <path d={line(0)} fill="none" stroke={series[0].color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></>}
      {kind === 'bars' && data.map((d, i) => series.map((s, k) => { const h = (d.v[k] / max) * ph; if (h <= 0) return null;
        const x = cx(i) - (series.length * (bw + 2)) / 2 + k * (bw + 2) + 1;
        return <path key={i + '-' + k} d={top(x, y(d.v[k]), bw, h)} fill={s.color} opacity={hi === null || hi === i ? 1 : .45}/>; }))}
      {kind === 'area' && hi !== null && <circle cx={cx(hi)} cy={y(data[hi].v[0])} r="4.5" fill={series[0].color} stroke="var(--surface,#fff)" strokeWidth="2"/>}
      {hi !== null && <line x1={cx(hi)} x2={cx(hi)} y1={pad.t} y2={y(0)} className="cross"/>}
      {data.map((d, i) => i % every === 0 && <text key={i} x={cx(i)} y={height - 7} textAnchor="middle" className="tick">{d.label}</text>)}
      {data.map((d, i) => <rect key={i} x={cx(i) - band / 2} y={pad.t} width={band} height={ph} fill="transparent"
        onPointerEnter={() => setHi(i)} onPointerMove={() => setHi(i)} onClick={() => setHi(i)}/>)}
    </svg>
    {empty && <p className="chart-empty">لا توجد بيانات في هذه الفترة</p>}
    {hi !== null && <div className="tip" style={{ left: tipLeft }}><b>{data[hi].full || data[hi].label}</b>
      {series.map((s, k) => <span key={s.name}><i style={{ background: s.color }}/>{s.name}: <b>{fmt(s, data[hi].v[k])}</b></span>)}</div>}
    <table className="sr"><caption>{series.map(s => s.name).join(' / ')}</caption><tbody>
      {data.map((d, i) => <tr key={i}><th>{d.full || d.label}</th>{series.map((s, k) => <td key={k}>{fmt(s, d.v[k])}</td>)}</tr>)}</tbody></table>
  </div>;
}

export const Legend = ({ series }: { series: Series[] }) => series.length > 1 ? <div className="legend">{series.map(s => <span key={s.name}><i style={{ background: s.color }}/>{s.name}</span>)}</div> : null;

/** Donut with a centre total and a legend that carries every number. */
export function Donut({ slices, center }: { slices: { label: string; value: number; color: string }[]; center: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0), R = 62, C = 2 * Math.PI * R;
  let off = 0;
  return <div className="donut">
    <svg viewBox="0 0 160 160" role="img" aria-label={slices.map(s => s.label + ' ' + s.value).join('، ')}>
      <circle cx="80" cy="80" r={R} className="donut-track"/>
      {total > 0 && slices.filter(s => s.value > 0).map(s => { const len = (s.value / total) * C, gap = slices.filter(x => x.value > 0).length > 1 ? 3 : 0;
        const el = <circle key={s.label} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="20" strokeDasharray={`${Math.max(len - gap, 0.1)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 80 80)"/>; off += len; return el; })}
      <text x="80" y="82" textAnchor="middle" className="donut-n">{total}</text>
      <text x="80" y="102" textAnchor="middle" className="donut-l">{center}</text>
    </svg>
    <ul>{slices.map(s => <li key={s.label}><i style={{ background: s.color }}/><span>{s.label}</span><b>{s.value}</b>
      <small>{total ? Math.round((s.value / total) * 100) : 0}%</small></li>)}</ul>
  </div>;
}

/** Ranked horizontal bars (brands, etc.). */
export function HBars({ rows, color, format = compact }: { rows: { label: string; value: number; note?: string }[]; color: string; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  if (!rows.length) return <p className="chart-empty static">لا توجد بيانات في هذه الفترة</p>;
  return <div className="hbars">{rows.map(r => <div key={r.label} className="hrow">
    <span className="hl">{r.label}{r.note && <small>{r.note}</small>}</span>
    <span className="ht"><i style={{ width: Math.max(2, (r.value / max) * 100) + '%', background: color }}/></span>
    <b>{format(r.value)}</b></div>)}</div>;
}
