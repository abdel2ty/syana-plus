'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuStore, LuCircleCheck, LuTicket, LuHouse, LuListOrdered, LuPhone, LuChevronLeft, LuChevronsUp } from 'react-icons/lu';
import { db, AR, money, wa, iso } from '@/lib/db';
import { toast } from '@/lib/fx';
import { Loader } from '@/components/ui';
import { useReveal } from '@/components/useReveal';
import { useShop } from '@/lib/shop';
import { GROUPS, groupOf } from '@/lib/stages';
import Mat from '@/components/Mat';
import Anatomy, { Tip } from '@/components/Anatomy';
import Intro from '@/components/Intro';

const STAGES = [['received','diagnosing'],['awaiting_approval','queued','awaiting_parts'],['in_progress'],['testing'],['ready']];
const FAULTS: [string, string, string][] = [
  ['الشاشة', 'M7 2h10v20H7zM9 6l4 5-3 3 4 4', 'screen'],
  ['البطارية', 'M7 5h10v17H7zM10 2h4v3M13 9l-3 5h4l-3 5', 'battery'],
  ['الشحن', 'M9 2v6M15 2v6M6 8h12v3a6 6 0 01-12 0zM12 17v5', 'charging'],
  ['سقوط في الماء', 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z', 'water'],
  ['الصوت', 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6', 'sound'],
  ['لا يعمل', 'M12 3v9M7 6a8 8 0 1010 0', 'power'],
];
const TABS = [['home','الرئيسية',LuHouse],['queue','الطابور',LuListOrdered],['help','التواصل',LuPhone]] as const;
const T = ({children}:{children:React.ReactNode}) => <bdi>{children}</bdi>;
const Icon = ({d}:{d:string}) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} pathLength="1"/></svg>;
const dirOf = (v:string) => { const m = v.match(/[A-Za-z\u0590-\u08FF]/); return !m || /[\u0590-\u08FF]/.test(m[0]) ? 'rtl' : 'ltr'; };
const toRef = (v:string) => { const n = v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''); return n ? 'SP-'+n.padStart(6,'0') : ''; };

// Resets on every full load, so the intro always waits for "ادخل"; in-app trips back home skip it.
let entered = false;

export default function Home() {
  const [rows,set] = useState<any[]|null>(null), [mine,setMine] = useState(''), [failed,setFailed] = useState(false);
  const [tab,setTab] = useState<'home'|'queue'|'help'>('home'), [install,setInstall] = useState<any>(null);
  const before = useRef('');
  const tabsRef = useRef<HTMLDivElement>(null), [ind,setInd] = useState({x:0,w:0}), [scrolled,setScrolled] = useState(false);
  const [miss,setMiss] = useState(''), [leaving,setLeaving] = useState(false);
  const shop = useShop(), [part,setPart] = useState(''), [device,setDevice] = useState('');
  const dev = device.trim() ? 'جهاز ' + iso(device.trim()) : 'جهازي';
  const ask = (text:string) => wa(shop.whatsapp, 'السلام عليكم، ' + text);
  const [intro,setIntro] = useState(!entered);
  // The intro stays until the visitor taps, then lifts up and away.
  const enter = () => { if (leaving) return; setLeaving(true); entered = true; setTimeout(() => setIntro(false), 1100); };
  useEffect(() => { const q = new URLSearchParams(location.search).get('tab'); if (q==='queue'||q==='help') setTab(q);
    try { setMine(localStorage.getItem('myRef') || ''); setDevice(localStorage.getItem('myDevice') || ''); } catch {}
    const offer = (e:any) => { e.preventDefault(); setInstall(e); };
    addEventListener('beforeinstallprompt', offer);
    const load = async () => { const { data, error } = await db.rpc('public_queue'); setFailed(!!error); if (!error) set(data); };
    load(); const id = setInterval(load, 30000);
    return () => { clearInterval(id); removeEventListener('beforeinstallprompt', offer); }; }, []);
  const me = rows?.find(r => r.ref === mine);
  useEffect(() => { const fit = () => { const b = tabsRef.current?.querySelector<HTMLElement>('[aria-current=true]'); if (b) setInd({x:b.offsetLeft,w:b.offsetWidth}); };
    fit(); addEventListener('resize',fit); (document as any).fonts?.ready.then(fit); return () => removeEventListener('resize',fit); }, [tab, intro]);
  useEffect(() => { const on = () => setScrolled(scrollY > 6); on(); addEventListener('scroll',on,{passive:true}); return () => removeEventListener('scroll',on); }, []);
  useReveal([tab, rows?.length, intro && !leaving, !!me]);
  useEffect(() => { const now = me ? me.ref+me.status : ''; if (me && before.current.startsWith(me.ref) && before.current !== now) toast('تحديث حالة الجهاز: '+AR[me.status]); before.current = now; }, [me?.ref, me?.status]);
  useEffect(() => { if (rows && mine && !rows.some(r => r.ref === mine)) { setMine(''); try { localStorage.removeItem('myRef'); } catch {} } }, [rows, mine]);
  const save = (ref:string) => { setMine(ref); try { localStorage.setItem('myRef', ref); } catch {} };
  const saveDevice = (v:string) => { setDevice(v); try { localStorage.setItem('myDevice', v); } catch {} };
  const find = (e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const ref = toRef(new FormData(e.currentTarget).get('n') as string); if (!ref) return;
    if (!rows || rows.some(r => r.ref === ref)) { setMiss(''); save(ref); } else setMiss(ref); };
  const stage = me ? STAGES.findIndex(s => s.includes(me.status)) : -1;

  const track = <div className="card hero" aria-live="polite" data-rv>
    {me ? <>
      <small><T>{me.device}</T></small><h1>{AR[me.status]}</h1>
      <div className="bar">{STAGES.map((_,i) => <i key={i} className={i<=stage?'on':''} style={{ ['--k' as any]: i }}/>)}</div>
      <dl><div><dt>دورك</dt><dd>{me.turn ?? 'جاهز للاستلام'}</dd></div><div><dt>التكلفة</dt><dd>{me.price==null ? 'بعد الفحص' : <T>{money(me.price)}</T>}</dd></div></dl>
      <button className="link" onClick={() => save('')}>جهاز آخر</button>
    </> : <>
      <h1>متابعة الجهاز</h1>
      <form onSubmit={find}>
        <input name="n" inputMode="numeric" autoComplete="off" enterKeyHint="search" placeholder="رقم الإيصال" aria-label="رقم الإيصال" required onChange={() => setMiss('')}/><button>عرض</button></form>
      {miss && <p className="miss">مفيش جهاز بالرقم <bdi dir="ltr">{miss}</bdi> في الطابور حاليًا. اتأكد من رقم الإيصال أو راجعنا في الفرع.</p>}
    </>}
  </div>;

  return <div className="site">
    {intro && <Intro leaving={leaving} onEnter={enter}/>}

    <header className={'topbar' + (scrolled ? ' scrolled' : '')}><img className="logo" src="/logo-white.png" alt="صيانة بلس"/><span className="grow"/>
      {install && <button className="install" data-snd onClick={() => { install.prompt(); setInstall(null); }}>تثبيت التطبيق</button>}
      <div className="tabs" ref={tabsRef}><i className="tab-ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }}/>{TABS.map(([k,n,Ic]) => <button key={k} aria-current={tab===k} onClick={() => { setTab(k); scrollTo(0,0); }}><Ic aria-hidden="true"/>{n}</button>)}</div></header>

    {failed && <p role="alert" className="fail">تعذر التحديث. ستتم إعادة المحاولة تلقائيًا.</p>}

    {tab==='home' && <div className="page">
      <div className="colA">
        <label className="card devcard c-dev" data-rv><span>نوع جهازك <small>(اختياري، بيتكتب في رسالة الواتساب)</small></span>
          <input value={device} onChange={e => saveDevice(e.target.value)} placeholder="مثال: آيفون 13 أو سامسونج A54" maxLength={40} autoComplete="off" dir={dirOf(device)} enterKeyHint="done"/></label>
        <div className="o1 c-mat" data-rv><Mat onPick={setPart} active={part} title="اختر الجزء المتعطل">
          {part && <a className="pick" data-snd href={ask('عندي مشكلة في '+part+' '+(device.trim() ? dev : 'في جهازي'))} target="_blank" rel="noreferrer">استفسار عن {part}</a>}</Mat></div>
        <div className="card o3 c-tiles" data-rv><h2>نوع العطل</h2><p className="sub">اضغط على العطل وشوف إيه اللي بيحصل جوّه جهازك.</p><div className="tiles">
          {FAULTS.map(([n,d,slug]) => <Link key={n} data-snd href={'/fault/'+slug}><span><Icon d={d}/></span>{n}</Link>)}</div></div>
        <div className="o3 c-anat"><Anatomy ask={ask} dev={dev}/></div>
      </div>
      <div className="colB">
        <div className="o2">{track}<Tip/></div>
        <div className="o4">{!rows ? (!failed && <Loader/>) : <div className="card" data-rv>
          <h2>الأجهزة في الطابور</h2>
          {!rows.length && <p>لا توجد أجهزة حاليًا.</p>}
          {rows.slice(0,5).map(r => <button key={r.ref} className={r.ref===mine?'item mine':'item'} onClick={() => { save(r.ref); scrollTo(0,0); }}>
            <span className="num">{r.turn ?? <LuCircleCheck aria-label="جاهز"/>}</span><span><b><T>{r.device}</T></b><small><T>{r.work || AR[r.status]}</T></small></span><small>{AR[r.status]}<br/>{r.price==null ? '' : <T>{money(r.price)}</T>}</small></button>)}
          {rows.length > 5 && <button className="link more" onClick={() => setTab('queue')}>عرض الطابور كاملًا ({rows.length})</button>}
        </div>}</div>
      </div>
    </div>}

    {tab==='queue' && (() => {
      const all = rows||[], key = (r:any) => groupOf(r.status)?.key;
      const now = all.filter(r => key(r)==='work'), next = all.filter(r => key(r)==='check'||key(r)==='wait'), done = all.filter(r => key(r)==='ready');
      const row = (r:any, ready=false) => { const at = STAGES.findIndex(s => s.includes(r.status));
        return <li key={r.ref} data-rv><button className={'qrow'+(r.ref===mine?' mine':'')} style={{ ['--c' as any]: groupOf(r.status)?.color }} onClick={() => { save(r.ref); scrollTo(0,0); }}>
          <span className="qn">{r.turn ?? <LuCircleCheck aria-label="جاهز"/>}</span>
          <span className="qt"><b><T>{r.device}</T></b><small><T>{r.work || AR[r.status]}</T></small></span>
          <span className="qs"><span className="qst"><i/>{AR[r.status]}</span>{r.price!=null && <small><T>{money(r.price)}</T></small>}</span>
          {!ready && <span className="mini" aria-hidden="true">{STAGES.map((_,k) => <i key={k} className={k<=at?'on':''}/>)}</span>}
        </button></li>; };
      const sec = (title:string, list:any[], color:string, empty:string, cls='', ready=false) => <section className="qsec"><h2><i style={{ background: color }}/>{title}<small>{list.length}</small></h2>
        {list.length ? <ul className={'qlist '+cls}>{list.map(r => row(r, ready))}</ul> : <p className="q-empty">{empty}</p>}</section>;
      return <div className="queue">
        <div className="q-head"><h1>طابور الأجهزة</h1><span className="live"><i/>يتحدث تلقائيًا</span></div>
        {me ? <div className="mine-strip"><LuTicket aria-hidden="true"/><div><b><T>{me.device}</T></b><small>{AR[me.status]}{me.turn != null && <> · دورك رقم <T>{me.turn}</T></>}</small></div>
          <button className="ghost" onClick={() => save('')}>إلغاء</button></div> : <p className="q-hint">اضغط على جهازك لمتابعته.</p>}
        {!rows ? (!failed && <Loader/>) : <>
          {sec('قيد التنفيذ', now, GROUPS[2].color, 'لا توجد أجهزة قيد الإصلاح الآن.', 'now')}
          <div className="q-cols">{sec('قيد الانتظار', next, GROUPS[1].color, 'لا توجد أجهزة في الانتظار.')}{sec('جاهز للتسليم', done, GROUPS[3].color, 'لا توجد أجهزة جاهزة.', '', true)}</div></>}
      </div>; })()}

    {tab==='help' && (() => { const ctx = me ? ' (' + iso(me.device) + '، رقم الإيصال ' + me.ref + ')' : '';
      const Q: [string,string][] = [['عايز أسأل عن جهازي','ممكن أسأل عن '+(me ? 'جهاز '+iso(me.device) : 'جهازي')+'؟'+(me ? ' رقم الإيصال '+me.ref : '')],
        ['عايز أعرف تكلفة الإصلاح','عايز أعرف تكلفة إصلاح '+dev+ctx],['هل الجهاز جاهز؟ هستلمه إمتى؟','هل '+dev+' جاهز للاستلام؟'+ctx]];
      return <div className="cpage">
        <div className="c-hero" data-rv><svg className="c-mark" viewBox="0 0 100 100" aria-hidden="true"><path d="M38 6h24a6 6 0 016 6v26h26a6 6 0 016 6v12a6 6 0 01-6 6H68v26a6 6 0 01-6 6H38a6 6 0 01-6-6V62H6a6 6 0 01-6-6V44a6 6 0 016-6h26V12a6 6 0 016-6z"/></svg><div><h1>كلّم {shop.contact_name}</h1><p>بنرد عليك في أقرب وقت.</p></div></div>
        <a className="wa-cta" data-rv data-snd href={ask('ممكن أسأل عن جهازي؟')} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/><span><b>ابدأ محادثة على واتساب</b><small dir="ltr">{shop.whatsapp}</small></span></a>
        <div className="card quick" data-rv><h2>رسايل جاهزة</h2>{Q.map(([n,t]) => <a key={n} data-snd href={ask(t)} target="_blank" rel="noreferrer">{n}<LuChevronLeft aria-hidden="true"/></a>)}</div>
        <div className="branch" data-rv><Link href="/admin" prefetch={false} className="hid" tabIndex={-1} aria-hidden="true"><LuStore/></Link><p>للمتابعة التفصيلية أو شرح حالة الجهاز، يرجى زيارة الفرع.</p></div></div>; })()}
  </div>;
}
