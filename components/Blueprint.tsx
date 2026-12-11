// Flat top-view technical drawing of a whole opened phone. Lines only.
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const R = (x: number, y: number, width: number, height: number, rx = 3) => <rect {...{ x, y, width, height, rx }} />;
const O = (cx: number, cy: number, r: number) => <circle {...{ cx, cy, r }} />;
const chip = (x: number, y: number, w: number, h: number) => <>{R(x, y, w, h, 2)}{R(x + 4, y + 4, w - 8, h - 8, 1)}
  <path d={seq(Math.floor(w / 6)).map(i => `M${x + 4 + i * 6} ${y}v-3M${x + 4 + i * 6} ${y + h}v3`).join('')} /></>;
const screw = (x: number, y: number) => <g key={x + '-' + y}>{O(x, y, 4.5)}<path d={`M${x - 2} ${y}h4M${x} ${y - 2}v4`} /></g>;
const PARTS: Record<string, [number, number, React.ReactNode]> = {
  'الشاشة': [316, 300, <>{R(40, 24, 280, 592, 34)}{R(48, 32, 264, 576, 28)}<path d="M320 250h7v70h-7M312 262v76" /></>],
  'الكاميرا': [62, 92, <>{R(62, 56, 70, 128, 14)}{[88, 146].map(y => <g key={y}>{O(97, y, 26)}{O(97, y, 19)}{O(97, y, 9)}{O(101, y - 4, 2.5)}</g>)}{O(122, 117, 5)}</>],
  'البوردة': [296, 108, <><path d="M140 62h158v168H62v-40h78z" />{chip(154, 82, 54, 54)}{chip(222, 82, 40, 40)}{chip(222, 138, 56, 30)}{chip(156, 160, 30, 30)}
    {seq(24).map(i => <g key={i}>{R(76 + (i % 12) * 17, 202 + Math.floor(i / 12) * 12, 9, 5, 1)}</g>)}
    {R(268, 72, 20, 52)}<path d="M272 80h12M272 88h12M272 96h12M272 104h12M272 112h12M208 108h14M181 136v24M186 175h36v-7M250 122v16" />{[[148, 70], [290, 222], [72, 220], [262, 190]].map(([x, y]) => screw(x, y))}</>],
  'البطارية': [76, 262, <>{R(76, 246, 190, 232, 12)}{R(84, 254, 174, 216, 8)}{[62, 50, 38].map(r => <circle key={r} cx="171" cy="362" r={r} strokeDasharray="5 4" />)}
    <path d="M177 332l-20 34h15l-9 28 24-38h-15zM110 246v-16h34v16M118 230v16M127 230v16M136 230v16M96 448h72M96 458h46" />{R(280, 240, 18, 250, 6)}<path d="M289 230v10M289 490v22h-40" /></>],
  'السماعة': [210, 44, <>{R(150, 40, 60, 10, 5)}<path d={seq(11).map(i => `M${155 + i * 5} 42v6`).join('')} />{R(62, 496, 78, 80, 10)}{O(101, 536, 28)}{O(101, 536, 18)}{O(101, 536, 6)}</>],
  'الشحن والمايك': [296, 566, <><path d="M146 500h152v76H146z" />{R(166, 590, 48, 14, 7)}{R(174, 594, 32, 6)}<path d="M174 590v-26h32v26M180 564v-14M188 564v-14M196 564v-14" />{O(236, 598, 3)}{O(248, 598, 3)}{O(260, 598, 3)}{R(236, 556, 18, 14)}{R(158, 510, 62, 24, 12)}{O(170, 522, 7)}{chip(250, 514, 32, 24)}{[[156, 564], [288, 510]].map(([x, y]) => screw(x, y))}</>],
};
export const NAMES = Object.keys(PARTS);
export default function Blueprint({ active, onPick }: { active: string; onPick: (n: string) => void }) {
  return <svg className="bp" viewBox="0 0 360 640" role="group" aria-label="رسم تفصيلي للموبايل من جوه">
    <defs><pattern id="bpg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity=".09" /></pattern></defs>
    <rect width="360" height="640" rx="22" fill="url(#bpg)" stroke="none" />
    <rect className="bp-frame" x="34" y="18" width="292" height="604" rx="40" pathLength="1" />
    {NAMES.map((n, i) => { const [x, y, art] = PARTS[n]; return <g key={n} className={'bp-part' + (active === n ? ' on' : '')} style={{ ['--i' as any]: i }}
      role="button" tabIndex={0} aria-label={n} aria-pressed={active === n} onClick={() => onPick(n)} onKeyDown={e => e.key === 'Enter' && onPick(n)}>
      {art}<circle className="bp-dot" cx={x} cy={y} r="11" /><text x={x} y={y + 4}>{i + 1}</text></g>; })}
  </svg>;
}
