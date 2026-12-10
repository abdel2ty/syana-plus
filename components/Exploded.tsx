'use client';
// Isometric exploded view: five real layers of a phone, each drawn flat and then laid into an isometric plane.
import { Defs, Display, BatteryLayer, BoardLayer, CamLayer, BackLayer, C } from './phone/parts';
const ART = [<Display key="d" />, <BatteryLayer key="b" />, <BoardLayer key="p" />, <CamLayer key="c" />, <BackLayer key="k" />];
const ISO = 'matrix(.707 .354 -.707 .354 0 0) scale(.8)';
const TX = 188, TY = 30, STEP = 92;
const corner = (i: number, x: number, y: number) => [TX + (x - y) * .8 * .707, TY + i * STEP + (x + y) * .8 * .354];
export default function Exploded({ names, active, onPick }: { names: string[]; active?: string; onPick?: (n: string) => void }) {
  const order = names.map((_, i) => i).reverse(); // bottom layer first so upper ones overlap it
  return <svg className="exploded pa" viewBox="0 0 300 545" role="group" aria-label="تشريح الموبايل: طبقاته من الشاشة للضهر">
    <Defs />
    {[[150, 0], [0, 310], [150, 310]].map(([x, y]) => { const a = corner(0, x, y), b = corner(names.length - 1, x, y);
      return <path key={x + '-' + y} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={C.mid} strokeWidth="1" strokeDasharray="3 4" opacity=".55" />; })}
    {order.map(i => { const n = names[i], on = active === n, y = TY + i * STEP;
      return <g key={n} className={'layer' + (on ? ' on' : '')} role="button" tabIndex={0} aria-label={n} aria-pressed={on}
        onClick={() => onPick?.(n)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick?.(n))}>
        {[5, 4, 3, 2, 1].map(k => <g key={k} transform={`translate(${TX} ${y + k}) ${ISO}`}><rect width="150" height="310" rx="24" fill={k > 2 ? C.ink : C.deep} /></g>)}
        <g transform={`translate(${TX} ${y}) ${ISO}`}>{ART[i]}<rect className="halo" width="150" height="310" rx="24" /></g></g>; })}
  </svg>;
}
