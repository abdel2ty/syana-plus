// Magnified "healthy vs faulty" close-up under each fault scene.
const ink = '#0b3047', deep = '#135e86', mid = '#2fa5e1', pale = '#d8eefa', bad = '#d9534f', gold = '#e8b84b';
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const ART: Record<string, (b: boolean) => React.ReactNode> = {
  screen: b => <>{seq(9).map(r => seq(9).map(c => <rect key={r + '-' + c} x={-54 + c * 12} y={-54 + r * 12} width="10" height="10" rx="1.5" fill={b && (c === 5 || Math.abs(c - r) < 1) ? ink : ['#7fd0f5', mid, pale][(r + c) % 3]} />))}
    {b && <path d="M-58 -30L-12 -8L2 4L58 22M-12 -8L-4 -58M2 4L-22 58M2 4L34 -40" stroke="#fff" strokeWidth="2" fill="none" />}</>,
  battery: b => <>{seq(6).map(i => { const y = -35 + i * 14, k = b ? (i - 2.5) * 7 : 0; return <path key={i} d={`M-48 ${y}Q0 ${y + k} 48 ${y}`} stroke={i % 2 ? gold : deep} strokeWidth="6" fill="none" strokeLinecap="round" />; })}
    {b && [[-18, 0, 6], [12, -6, 9], [24, 9, 5], [-2, 10, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke={bad} strokeWidth="1.5" />)}</>,
  charging: b => <><rect x="-46" y="-26" width="92" height="52" rx="24" fill={ink} /><rect x="-34" y="-7" width="68" height="14" rx="3" fill={pale} />{seq(8).map(i => <rect key={i} x={-30 + i * 8} y="-5" width="4" height="10" fill={b && (i === 2 || i === 5) ? '#4d8a5b' : gold} />)}
    {b && seq(16).map(i => <circle key={i} cx={-30 + (i * 23) % 62} cy={8 + (i * 7) % 14} r={3 + i % 3} fill="#9b8a77" />)}</>,
  water: b => <><rect x="-48" y="-40" width="96" height="80" rx="6" fill={deep} />{seq(5).map(i => <path key={i} d={`M-48 ${-28 + i * 14}H-20L-8 ${-22 + i * 14}H48`} stroke={mid} strokeWidth="1.5" fill="none" />)}<rect x="-22" y="-18" width="40" height="34" rx="3" fill={ink} />{seq(6).map(i => <path key={i} d={`M${-18 + i * 7} -18v-7M${-18 + i * 7} 16v7`} stroke={gold} strokeWidth="3" />)}
    {b && [[-28, 20, 11], [-18, 28, 8], [28, -20, 10], [36, -10, 6], [20, 22, 5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#7fbf9a" stroke="#fff" strokeDasharray="3 2" />)}</>,
  sound: b => <><rect x="-50" y="-22" width="34" height="44" rx="4" fill={deep} /><path d="M-16 -22L8 -40V40L-16 22Z" fill={mid} stroke={ink} />{seq(3).map(i => <path key={i} d={`M${18 + i * 12} ${-14 - i * 9}q12 ${14 + i * 9} 0 ${28 + i * 18}`} fill="none" stroke={b ? bad : ink} strokeWidth="3" strokeDasharray={b ? '3 9' : undefined} opacity={b ? .7 : 1} />)}
    {b && seq(10).map(i => <circle key={i} cx={6 + i % 3 * 5} cy={-30 + i * 6.5} r="4" fill="#9b8a77" />)}</>,
  power: b => <><path d="M-52 0H-30M-10 0H12M36 0H52" stroke={gold} strokeWidth="5" /><rect x="-30" y="-12" width="20" height="24" rx="3" fill={ink} /><rect x="12" y="-24" width="24" height="48" rx="3" fill={b ? bad : deep} />{seq(4).map(i => <path key={i} d={`M12 ${-16 + i * 11}h-6M36 ${-16 + i * 11}h6`} stroke={ink} strokeWidth="2" />)}
    {b ? <path d="M22 -48L12 -30h10l-6 14 18-22H24l8 -10Z" fill={gold} stroke={ink} /> : <circle cx="24" cy="0" r="5" fill="#7ee0a0" />}</>,
};
export default function Compare({ kind }: { kind: string }) {
  const art = ART[kind];
  if (!art) return null;
  return <svg className="fcmp" viewBox="0 0 360 180" role="img" aria-label="مقارنة بين السليم والعطل">
    {[false, true].map(b => <g key={String(b)} transform={`translate(${b ? 90 : 270} 78)`}>
      <clipPath id={'c' + Number(b)}><circle r="70" /></clipPath><circle r="70" fill={pale} />
      <g clipPath={`url(#c${Number(b)})`}><g transform="scale(1.2)">{art(b)}</g></g><circle r="70" fill="none" stroke={b ? bad : mid} strokeWidth="4" />
      <text y="94" textAnchor="middle" fontSize="14" fontWeight="600" fill={ink}>{b ? 'وقت العطل' : 'وهو سليم'}</text></g>)}
  </svg>;
}
