// Clean flat line drawing of an opened phone, with a labelled leader line for each part.
const R = (x: number, y: number, width: number, height: number, rx = 3) => <rect {...{ x, y, width, height, rx }} />;
const O = (cx: number, cy: number, r: number) => <circle {...{ cx, cy, r }} />;
// name: [label x, label y, leader end x, drawing]
const PARTS: Record<string, [number, number, number, React.ReactNode]> = {
  'الكاميرا': [48, 84, 124, <>{R(124, 44, 56, 80, 14)}{[66, 102].map(y => <g key={y}>{O(152, y, 15)}{O(152, y, 9)}{O(152, y, 3)}</g>)}</>],
  'البوردة': [352, 76, 276, <><path d="M188 44H276V138H124V130H188Z" />{R(196, 54, 36, 36)}{R(204, 62, 20, 20, 1)}{R(240, 54, 28, 24)}{R(240, 86, 28, 18)}{R(196, 100, 26, 26)}{R(232, 112, 36, 16)}
    <path d="M201 54v-4M209 54v-4M217 54v-4M225 54v-4M201 90v4M209 90v4M217 90v4M225 90v4" />{O(132, 134, 2)}{O(270, 133, 2)}{O(270, 48, 2)}</>],
  'الشاشة': [352, 220, 290, <>{R(110, 20, 180, 390, 32)}{R(117, 27, 166, 376, 26)}<path d="M290 106h4v38h-4M110 96h-4v24h4M110 128h-4v24h4" /></>],
  'البطارية': [48, 230, 130, <>{R(130, 150, 140, 164, 12)}{R(137, 157, 126, 150, 8)}<path d="M184 138v12M216 138v12M184 144h32M205 204l-20 34h16l-8 30 24-40h-16z" /></>],
  'السماعة': [352, 360, 268, <>{R(178, 32, 44, 6)}{R(224, 340, 44, 42, 8)}<path d="M232 350h28M232 358h28M232 366h28M232 374h28" /></>],
  'الشحن والمايك': [48, 391, 182, <>{R(124, 324, 152, 66, 10)}{R(182, 386, 36, 10, 5)}<path d="M190 391h20M190 386v-22h20v22M200 364v-50" />{R(134, 338, 40, 18, 9)}{O(232, 391, 2)}{O(240, 391, 2)}{O(166, 378, 4)}</>],
};
export const NAMES = Object.keys(PARTS);
export default function Blueprint({ active, onPick }: { active: string; onPick: (n: string) => void }) {
  return <svg className="bp" viewBox="0 0 400 430" role="group" aria-label="رسم الموبايل من جوه">
    {NAMES.map((n, i) => { const [x, y, end, art] = PARTS[n]; return <g key={n} className={'bp-part' + (active === n ? ' on' : '')} style={{ ['--i' as any]: i }}
      role="button" tabIndex={0} aria-label={n} aria-pressed={active === n} onClick={() => onPick(n)} onKeyDown={e => e.key === 'Enter' && onPick(n)}>
      {art}<path className="bp-lead" d={`M${x < 200 ? x + 46 : x - 46} ${y}H${end}`} /><circle className="bp-end" cx={end} cy={y} r="3" />
      <rect className="bp-tag" x={x - 46} y={y - 15} width="92" height="30" rx="15" /><text x={x} y={y + 5}>{n}</text></g>; })}
  </svg>;
}
