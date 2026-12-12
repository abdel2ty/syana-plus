'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LuLayoutDashboard, LuWrench, LuClipboardPlus, LuPackage, LuUsers, LuSlidersHorizontal, LuChartColumn, LuVolume2, LuVolumeX, LuLogOut, LuEllipsis, LuHouse, LuImages, LuChevronRight } from 'react-icons/lu';
import { db } from '@/lib/db';
import { sound } from '@/lib/fx';
import Contact from './Contact';
import Logo from './Logo';
import { Loader } from './ui';
// Admin = a phone app on every screen: app bar on top, floating dock at the bottom, everything else in the launcher sheet.
const dockL = [['/admin','اللوحة',LuLayoutDashboard],['/tickets','الأجهزة',LuWrench]] as const;
const dockR = [['/gallery','قبل وبعد',LuImages]] as const;
const more = [['/parts','المخزن',LuPackage],['/customers','العملاء',LuUsers],['/reports','التقارير',LuChartColumn],['/settings','الإعدادات',LuSlidersHorizontal]] as const;
const TITLES: [string,string][] = [['/admin','اللوحة'],['/tickets/new','استلام جهاز'],['/tickets','الأجهزة'],['/gallery','قبل وبعد'],['/parts','المخزن'],['/customers','العملاء'],['/reports','التقارير'],['/settings','الإعدادات']];
const titleOf = (p:string) => p.startsWith('/tickets/') && p!=='/tickets/new' ? 'تفاصيل الجهاز' : TITLES.find(([h]) => h===p)?.[1] || 'صيانة بلس';
const nested = (p:string) => p==='/tickets/new' || (p.startsWith('/tickets/') && p!=='/tickets/new');
export default function Shell({children}:{children:React.ReactNode}) {
  const path = usePathname(), router = useRouter();
  const open = ['/','/login','/track'].includes(path) || path.startsWith('/fault');
  const [splash,setSplash] = useState(true);
  useEffect(() => { const id = setTimeout(()=>setSplash(false),1400); return () => clearTimeout(id); }, []);
  const [ok,setOk] = useState(false), [mute,setMute] = useState(false), [sheet,setSheet] = useState(false);
  useEffect(() => setSheet(false), [path]);
  useEffect(() => { if (process.env.NODE_ENV === 'production') navigator.serviceWorker?.register('/sw.js'); }, []);
  useEffect(() => { setMute(!!localStorage.getItem('mute'));
    // Sound only on main actions: [data-snd] elements and form submit buttons.
    const tap = (e:any) => { const el = e.target.closest('[data-snd],form button:not([type=button])'); if (el) sound(el.dataset.snd || 'tap'); };
    addEventListener('click', tap); return () => removeEventListener('click', tap); }, []);
  useEffect(() => { if (!open) db.auth.getSession().then(({data}) => data.session ? setOk(true) : router.replace('/login')); }, [path]);
  const pend = useRef<(() => void) | null>(null);
  useEffect(() => { pend.current?.(); pend.current = null; }, [path]);
  useEffect(() => {
    // Internal links open the next page as a circle growing from the tap point (where the browser supports view transitions).
    const go = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      const svt = (document as any).startViewTransition;
      if (!a || a.target || a.hasAttribute('download') || !svt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const u = new URL(a.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); e.stopPropagation(); if (a.dataset.snd !== undefined) sound((a.dataset.snd as any) || 'tap');
      const s = document.documentElement.style; s.setProperty('--vx', e.clientX + 'px'); s.setProperty('--vy', e.clientY + 'px');
      svt.call(document, () => new Promise<void>(res => { pend.current = res; router.push(u.pathname + u.search + u.hash); setTimeout(res, 900); }));
    };
    document.addEventListener('click', go, true); return () => document.removeEventListener('click', go, true);
  }, [router]);
  if (splash && path !== '/') return <Loader/>;
  if (open) return <main key={path} className={path==='/' ? 'site-main' : undefined}>{children}{path==='/track' && <Contact/>}</main>;
  if (!ok) return <Loader/>;
  const MuteIcon = mute ? LuVolumeX : LuVolume2;
  const isOn = (h:string) => h==='/tickets' ? path==='/tickets' || (path.startsWith('/tickets/') && path!=='/tickets/new') : path===h;
  const moreOn = more.some(([h]) => path===h);
  const toggleMute = () => { mute ? localStorage.removeItem('mute') : localStorage.setItem('mute','1'); setMute(!mute); };
  const out = async () => { await db.auth.signOut(); location.href='/login'; };
  const dk = ([h,t,Ic]:readonly [string,string,any]) => <Link key={h} href={h} className={'tab dk'+(isOn(h)?' on':'')} aria-current={isOn(h)?'page':undefined}><Ic aria-hidden="true"/><span>{t}</span></Link>;
  return <div className="app appshell">
    <header className="abar"><div className="abar-in">
      {nested(path) ? <button type="button" className="tab abar-back" aria-label="رجوع" onClick={() => router.back()}><LuChevronRight aria-hidden="true"/></button>
        : <Link href="/admin" className="abar-logo" aria-label="اللوحة"><Logo/></Link>}
      <div className="abar-t"><small>{new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'Africa/Cairo'})}</small><b>{titleOf(path)}</b></div>
      <button type="button" className="tab abar-ic" aria-label={mute?'تشغيل الصوت':'كتم الصوت'} onClick={toggleMute}><MuteIcon aria-hidden="true"/></button>
    </div></header>
    <main key={path}>{children}</main>
    <nav className="dock" aria-label="القائمة الرئيسية"><div className="dock-in">
      {dockL.map(dk)}
      <Link href="/tickets/new" className="tab dk fab" aria-label="استلام جهاز جديد"><LuClipboardPlus aria-hidden="true"/></Link>
      {dockR.map(dk)}
      <button type="button" className={'tab dk'+(moreOn?' on':'')} onClick={() => setSheet(true)}><LuEllipsis aria-hidden="true"/><span>المزيد</span></button>
    </div></nav>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div className="sheet-in launch" onClick={e => e.stopPropagation()}>
      <i className="grab" aria-hidden="true"/>
      <div className="launch-grid">
        {more.map(([h,t,Ic]) => <Link key={h} href={h} className={path===h?'on':''}><span><Ic aria-hidden="true"/></span>{t}</Link>)}
        <Link href="/"><span><LuHouse aria-hidden="true"/></span>صفحة العملاء</Link>
        <button type="button" className="tab" onClick={toggleMute}><span><MuteIcon aria-hidden="true"/></span>{mute?'تشغيل الصوت':'كتم الصوت'}</button>
        <button type="button" className="tab out" onClick={out}><span><LuLogOut aria-hidden="true"/></span>خروج</button>
      </div></div></div>}
  </div>;
}
