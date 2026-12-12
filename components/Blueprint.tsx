// Clean flat line drawing of an opened phone, with a labelled leader line for each part.
const R = (x: number, y: number, width: number, height: number, rx = 3) => <rect {...{ x, y, width, height, rx }} />;
const O = (cx: number, cy: number, r: number) => <circle {...{ cx, cy, r }} />;
// name: [label x, label y, leader end x, drawing]
const PARTS: Record<string, [number, number, number, React.ReactNode]> = {
  'الكاميرا': [48, 84, 124, <>{R(124, 44, 56, 80, 14)}{[66, 102].map(y => <g key={y}>{O(152, y, 15)}{O(152, y, 9)}{O(152, y, 3)}</g>)}{[66, 102].map(y => <g key={'r' + y}>{O(152, y, 12)}<path d={`M145 ${y - 3}q3-5 9-5`} /></g>)}{O(170, 56, 4)}{O(170, 70, 2)}{R(164, 92, 11, 20, 5)}<path d="M137 124v12h24" /></>],
  'البوردة': [352, 76, 276, <><path d="M188 44H276V138H124V130H188Z" />{R(196, 54, 36, 36)}{R(204, 62, 20, 20, 1)}{R(240, 54, 28, 24)}{R(240, 86, 28, 18)}{R(196, 100, 26, 26)}{R(232, 112, 36, 16)}
    <path d="M201 54v-4M209 54v-4M217 54v-4M225 54v-4M201 90v4M209 90v4M217 90v4M225 90v4" />{O(132, 134, 2)}{O(270, 133, 2)}{O(270, 48, 2)}{[0, 1, 2, 3, 4].map(k => <g key={k}>{R(240 + k * 6, 110, 4, 6, 1)}{R(196 + k * 7, 130, 4, 4, 1)}{O(209 + (k % 3) * 5, 67 + Math.floor(k / 3) * 8, 1)}</g>)}{R(244, 58, 20, 16, 1)}<path d="M232 72h8M232 80h4v14h4M222 112h10M268 66h4v30h-4M196 96h26" />{R(262, 122, 10, 12, 1)}</>],
  'الشاشة': [352, 220, 290, <>{R(110, 20, 180, 390, 32)}{R(117, 27, 166, 376, 26)}<path d="M290 106h4v38h-4M110 96h-4v24h4M110 128h-4v24h4" />{R(172, 30, 56, 14, 7)}{O(216, 37, 3)}<path d="M113 60v60M113 150v180M287 160v200M130 404h40M230 404h40" /></>],
  'البطارية': [48, 230, 130, <>{R(130, 150, 140, 164, 12)}{R(137, 157, 126, 150, 8)}<path d="M184 138v12M216 138v12M184 144h32M205 204l-20 34h16l-8 30 24-40h-16z" />{R(146, 144, 26, 6, 1)}<path d="M159 144v-6M144 164h24M232 164h24M144 292h20M236 292h20M150 300h100" />{R(238, 174, 18, 40, 2)}</>],
  'السماعة': [352, 360, 268, <>{R(178, 32, 44, 6)}{R(224, 340, 44, 42, 8)}<path d="M232 350h28M232 358h28M232 366h28M232 374h28" />{[0, 1, 2, 3, 4, 5].map(k => <g key={k}>{O(184 + k * 6, 35, 1)}</g>)}{R(229, 344, 34, 14, 3)}{O(230, 376, 2)}{O(262, 376, 2)}</>],
  'الشحن والمايك': [48, 391, 182, <>{R(124, 324, 152, 66, 10)}{R(182, 386, 36, 10, 5)}<path d="M190 391h20M190 386v-22h20v22M200 364v-50" />{R(134, 338, 40, 18, 9)}{O(232, 391, 2)}{O(240, 391, 2)}{O(166, 378, 4)}{[0, 1, 2, 3, 4, 5].map(k => <path key={k} d={`M${188 + k * 5} 388v5`} />)}{R(246, 362, 0, 0)}{R(138, 356, 34, 12, 2)}<path d="M144 356v12M166 356v12M180 340h34v18M182 348h26" />{O(134, 378, 2)}{O(266, 388, 2)}</>],
};
export const NAMES = Object.keys(PARTS);
export default function Blueprint({ active, onPick }: { active: string; onPick: (n: string) => void }) {
  return <svg className="bp" viewBox="0 0 400 430" role="group" aria-label="رسم الموبايل من جوه">
    <g className="bp-bg" aria-hidden="true">
      {[[118, 48], [282, 148], [118, 148], [282, 316], [118, 316], [160, 396], [240, 396]].map(([x, y]) => <g key={x + '-' + y}>{O(x, y, 3.5)}<path d={`M${x - 2} ${y}h4M${x} ${y - 2}v4`} /></g>)}
      <path d="M121 142h62v6M121 320h158M279 150v168M274 150v168M121 150v166M188 138v12M262 307v17M200 307v17" />
      {R(120, 196, 7, 52, 2)}{R(273, 230, 6, 34, 2)}{[0, 1, 2, 3].map(k => <circle key={k} cx="200" cy="228" r={50 - k * 4} opacity=".25" />)}
    </g>
    {NAMES.map((n, i) => { const [x, y, end, art] = PARTS[n]; return <g key={n} className={'bp-part' + (active === n ? ' on' : '')} style={{ ['--i' as any]: i }}
      role="button" tabIndex={0} aria-label={n} aria-pressed={active === n} onClick={() => onPick(n)} onKeyDown={e => e.key === 'Enter' && onPick(n)}>
      {art}<path className="bp-lead" d={`M${x < 200 ? x + 46 : x - 46} ${y}H${end}`} /><circle className="bp-end" cx={end} cy={y} r="3" />
      <rect className="bp-tag" x={x - 46} y={y - 15} width="92" height="30" rx="15" /><text x={x} y={y + 5}>{n}</text></g>; })}
  </svg>;
}
