'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LuLayoutDashboard, LuWrench, LuClipboardPlus, LuPackage, LuUsers, LuSlidersHorizontal, LuChartColumn, LuVolume2, LuVolumeX, LuLogOut, LuEllipsis, LuHouse } from 'react-icons/lu';
import { db } from '@/lib/db';
import { sound } from '@/lib/fx';
import Contact from './Contact';
import Logo from './Logo';
import { Loader } from './ui';
const tabs = [['/admin','اللوحة',LuLayoutDashboard],['/tickets','الأجهزة',LuWrench],['/tickets/new','استلام',LuClipboardPlus],['/parts','المخزن',LuPackage]] as const;
const side = [['/admin','اللوحة',LuLayoutDashboard],['/tickets','الأجهزة',LuWrench],['/parts','المخزن',LuPackage],['/customers','العملاء',LuUsers],['/reports','التقارير',LuChartColumn],['/settings','الإعدادات',LuSlidersHorizontal]] as const;
const more = [['/customers','العملاء',LuUsers],['/reports','التقارير',LuChartColumn],['/settings','الإعدادات',LuSlidersHorizontal]] as const;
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
  const act = (h:string) => h==='/admin' ? path===h : isOn(h);
  return <div className="app appshell">
    <aside className="side" aria-label="القائمة الرئيسية">
      <Link href="/admin" className="side-logo"><Logo/></Link>
      <Link href="/tickets/new" className="side-cta"><LuClipboardPlus aria-hidden="true"/>استلام جهاز جديد</Link>
      <div className="side-nav" role="navigation">{side.map(([h,t,Ic]) => <Link key={h} href={h} className={act(h)?'on':''} aria-current={act(h)?'page':undefined}><Ic aria-hidden="true"/>{t}</Link>)}</div>
      <div className="side-foot">
        <Link href="/"><LuHouse aria-hidden="true"/>صفحة العملاء</Link>
        <button onClick={() => { mute ? localStorage.removeItem('mute') : localStorage.setItem('mute','1'); setMute(!mute); }}>{mute ? <LuVolumeX aria-hidden="true"/> : <LuVolume2 aria-hidden="true"/>}{mute?'تشغيل الصوت':'كتم الصوت'}</button>
        <button onClick={async()=>{await db.auth.signOut(); location.href='/login';}}><LuLogOut aria-hidden="true"/>خروج</button></div>
    </aside>
    <main key={path}>{children}</main>
    <div className="tabbar" role="navigation">
      {tabs.map(([h,t,Ic]) => <Link key={h} href={h} className={'tab'+(isOn(h)?' on':'')+(h==='/tickets/new'?' cta':'')}><Ic aria-hidden="true"/>{t}</Link>)}
      <button className={'tab'+(moreOn?' on':'')} onClick={() => setSheet(true)}><LuEllipsis aria-hidden="true"/>المزيد</button></div>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div className="sheet-in" onClick={e => e.stopPropagation()}>
      {more.map(([h,t,Ic]) => <Link key={h} href={h}><Ic aria-hidden="true"/>{t}</Link>)}
      <Link href="/"><LuHouse aria-hidden="true"/>صفحة العملاء</Link>
      <button onClick={() => { mute ? localStorage.removeItem('mute') : localStorage.setItem('mute','1'); setMute(!mute); }}>{mute ? <LuVolumeX aria-hidden="true"/> : <LuVolume2 aria-hidden="true"/>}{mute?'تشغيل الصوت':'كتم الصوت'}</button>
      <button onClick={async()=>{await db.auth.signOut(); location.href='/login';}}><LuLogOut aria-hidden="true"/>خروج</button></div></div>}
  </div>;
}
