import { TeardownArt } from './Teardown';
// Silicone repair mat, top view, modelled on the real one: raised rim, a tool tray along the top, and a big work area with three recessed cells.
// One blue only. Depth comes from darker recesses and a thin lighter lip, never from shadows.
const Pocket = ({x,y,w,h,r=8,d=1}:{x:number;y:number;w:number;h:number;r?:number;d?:number}) =>
  <g><rect className="lip" x={x} y={y+1.6} width={w} height={h} rx={r}/><rect className={'pocket p'+d} x={x} y={y} width={w} height={h} rx={r}/></g>;
const Round = ({cx,cy,r}:{cx:number;cy:number;r:number}) =>
  <g><circle className="lip" cx={cx} cy={cy+1.6} r={r}/><circle className="pocket p2" cx={cx} cy={cy} r={r}/><circle className="ring" cx={cx} cy={cy} r={r-7}/></g>;
export default function Mat({onPick, active, title, children}:{onPick?:(p:string)=>void; active?:string; title?:string; children?:React.ReactNode}) {
  return <div className="matwrap">
    {title && <p className="mat-hint">{title}</p>}
    <svg className="matsvg" viewBox="0 0 540 450" role="group" aria-label="مات صيانة من الأعلى">
      <rect className="mat-base" width="540" height="450" rx="22"/>
      <rect className="mat-rim" x="5" y="5" width="530" height="440" rx="18"/>
      {/* tool tray */}
      <Pocket x={14} y={14} w={512} h={76} r={12}/>
      <Pocket x={26} y={25} w={158} h={25} r={6} d={2}/><Pocket x={26} y={56} w={158} h={25} r={6} d={2}/>
      <Round cx={222} cy={52} r={27}/>
      <Pocket x={258} y={26} w={52} h={52} r={8} d={2}/><Pocket x={318} y={26} w={44} h={52} r={6} d={2}/><Pocket x={370} y={26} w={44} h={52} r={6} d={2}/>
      <Round cx={452} cy={52} r={25}/><Pocket x={487} y={36} w={28} h={32} r={5} d={2}/>
      {/* work area */}
      <Pocket x={14} y={100} w={512} h={336} r={14}/>
      <g transform="translate(40 118)"><TeardownArt onPick={onPick} active={active}/></g>
    </svg>{children}</div>;
}
