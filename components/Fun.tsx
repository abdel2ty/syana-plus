'use client';
import { hello } from '@/lib/msgs';
import { useEffect, useRef, useState } from 'react';
import { wa } from '@/lib/db';
import { sound } from '@/lib/fx';
const SCREWS = [[60,50],[200,50],[60,150],[200,150]], HOME = [130,100];
const TIPS = ['اسحب المفك لحد المسمار، ولف بإيدك حواليه.','نصيحة: بلاش تسيب الموبايل في الشمس أو العربية.','لو الموبايل وقع في مية: اقفله وما تشحنوش، وهاته بسرعة.','البطارية المنفوخة خطر، ما تضغطش عليها ولا تشحنها.','اعمل نسخة من صورك قبل أي صيانة.'];
const head = '<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="11" fill="#9fcee3" stroke="#536872"/><path d="M12 5v14M5 12h14" stroke="#1c4a5f" stroke-width="3"/></svg>';
function rain() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i=0;i<36;i++) { const s = document.createElement('div'), side = i%3, size = 14+Math.random()*18;
    s.className = 'fall'; s.innerHTML = head;
    const x = side===0 ? Math.random()*innerWidth : side===1 ? -30 : innerWidth+30, y = side===0 ? -40 : Math.random()*innerHeight*.5;
    const dx = side===0 ? (Math.random()-.5)*120 : (side===1?1:-1)*(60+Math.random()*innerWidth*.5);
    Object.assign(s.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'}); document.body.append(s);
    s.animate([{transform:'none'},{transform:`translate(${dx}px,${innerHeight-y-size}px) rotate(${Math.random()*900}deg)`}],{duration:700+Math.random()*900,easing:'cubic-bezier(.5,0,1,1)',fill:'forwards'});
    setTimeout(()=>s.remove(),3000); if (i%9===0) setTimeout(()=>sound('tap'),700+i*20); }
}
export default function Fun() {
  const [open,setOpen] = useState(false), [pos,setPos] = useState(HOME), [on,setOn] = useState(-1), [turns,setTurns] = useState([0,0,0,0]), [tip,setTip] = useState(0);
  const drag = useRef(false), angle = useRef<number>(null), listening = useRef(false), last = useRef({v:null as number, t:0});
  const motion = useRef((e:DeviceMotionEvent) => { const a = e.accelerationIncludingGravity; if (!a || a.x==null) return;
    const v = a.x + a.y + a.z, l = last.current; if (l.v!=null && Math.abs(v-l.v)>22 && Date.now()-l.t>2500) { l.t = Date.now(); rain(); } l.v = v; });
  const listen = () => { if (!listening.current) { listening.current = true; addEventListener('devicemotion', motion.current); } };
  const shake = async () => { rain(); const D = (window as any).DeviceMotionEvent;
    if (D?.requestPermission) { try { if (await D.requestPermission() !== 'granted') return; } catch { return; } } listen(); };
  useEffect(() => { if (!(window as any).DeviceMotionEvent?.requestPermission) listen(); return () => removeEventListener('devicemotion', motion.current); }, []);
  const turn = (i:number, d:number) => setTurns(old => { const next = old.map((v,k) => k===i ? Math.max(0,Math.min(360,v+d)) : v);
    if (next[i]===360 && old[i]<360) sound('ok'); return next; });
  const move = (e:React.PointerEvent) => { if (!drag.current) return; const r = e.currentTarget.getBoundingClientRect(), x = e.clientX-r.left, y = e.clientY-r.top;
    if (on>=0) { const [sx,sy] = SCREWS[on], far = Math.hypot(x-sx,y-sy);
      if (far<60) { const a = Math.atan2(y-sy,x-sx)*180/Math.PI; if (angle.current!=null && far>8) turn(on, ((a-angle.current+540)%360)-180); angle.current = a; return; }
      setOn(-1); angle.current = null; }
    const hit = SCREWS.findIndex(([sx,sy]) => Math.hypot(x-sx,y-sy)<22);
    if (hit>=0) { setOn(hit); setPos(SCREWS[hit]); sound('tap'); } else setPos([x,y]); };
  const done = turns.every(v => v===360), phone = process.env.NEXT_PUBLIC_SHOP_WHATSAPP;
  return <div className="dock">
    {open && <div className="bench-game"><p aria-live="polite">{done ? 'عاش يا هندسة! ربطت كل المسامير.' : TIPS[tip]}</p>
      <div className="board" onPointerDown={e=>{drag.current=true; angle.current=null; e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={move} onPointerUp={()=>drag.current=false} onPointerCancel={()=>drag.current=false}>
        {SCREWS.map(([x,y],i) => <button key={i} className="screw" aria-label={'ربط المسمار '+(i+1)} onClick={e=>e.detail===0 && turn(i,90)} style={{left:x-18,top:y-18,transform:`rotate(${turns[i]}deg) scale(${1.25-turns[i]/1440})`}} dangerouslySetInnerHTML={{__html:head}}/>)}
        <div className="grip" style={{left:pos[0]-24,top:pos[1]-24,transform:`rotate(${on>=0?turns[on]:0}deg)`}}/></div>
      <small>مربوط {turns.filter(v=>v===360).length} من 4. اللف عكس الساعة بيفك.</small>
      <div><button onClick={()=>setTip((tip+1)%TIPS.length)}>نصيحة تانية</button><button onClick={()=>{setTurns([0,0,0,0]);setOn(-1);setPos(HOME);}}>من الأول</button></div></div>}
    <div className="dock-bar"><button onClick={()=>setOpen(!open)} aria-expanded={open}>{open?'إغلاق':'العب وانت مستني'}</button><button onClick={shake}>هزّ الموبايل</button>
      {phone && <a className="chat" href={wa(phone,hello)} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24"><path d="M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1zM9 9c0 3 3 6 6 6"/></svg>كلمنا واتساب</a>}</div></div>;
}
