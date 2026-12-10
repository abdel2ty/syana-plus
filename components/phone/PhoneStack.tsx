// Static (non-interactive) version of the exploded phone, used by the opening animation.
import { Defs, Display, BatteryLayer, BoardLayer, CamLayer, BackLayer, C } from './parts';
const ART = [<Display key="d" />, <BatteryLayer key="b" />, <BoardLayer key="p" />, <CamLayer key="c" />, <BackLayer key="k" />];
const ISO = 'matrix(.707 .354 -.707 .354 0 0) scale(.8)';
const TX = 188, TY = 30, STEP = 92;
export default function PhoneStack() {
  return <svg className="op-phone" viewBox="0 0 300 545" aria-hidden="true"><Defs />
    {[4, 3, 2, 1, 0].map(i => <g key={i} className="op-l" style={{ ['--i' as any]: i }}>
      {[5, 4, 3, 2, 1].map(k => <g key={k} transform={`translate(${TX} ${TY + i * STEP + k}) ${ISO}`}><rect width="150" height="310" rx="24" fill={k > 2 ? C.ink : C.deep} /></g>)}
      <g transform={`translate(${TX} ${TY + i * STEP}) ${ISO}`}>{ART[i]}</g></g>)}
  </svg>;
}
