'use client';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuRefreshCw, LuListOrdered, LuCircleCheck, LuCheck, LuBell, LuBellRing, LuSearch } from 'react-icons/lu';
import { AR, num, money } from '@/lib/db';
import { GROUPS, groupOf } from '@/lib/stages';
import { quick } from '@/lib/msgs';
import { PageHero } from './ui';

// The five steps the customer understands, mapped from the internal statuses.
export const RAIL: [string, string[]][] = [['فحص', ['received', 'diagnosing']], ['موافقة ودور', ['awaiting_approval', 'queued', 'awaiting_parts']], ['إصلاح', ['in_progress']], ['اختبار', ['testing']], ['جاهز', ['ready']]];
export const railAt = (status: string) => RAIL.findIndex(([, s]) => s.includes(status));
const SAY: Record<string, string> = {
  received: 'استلمنا جهازك وهنبدأ الفحص قريب.', diagnosing: 'بنفحص جهازك ونحدد العطل والسعر.',
  awaiting_approval: 'مستنيين موافقتك على السعر عشان نبدأ.', queued: 'جهازك في الدور وهنبدأ فيه أول ما ييجي دوره.',
  awaiting_parts: 'مستنيين قطعة الغيار توصل.', in_progress: 'الفني شغال على جهازك دلوقتي.',
  testing: 'بنجرّب الجهاز كويس قبل ما نسلّمه.', ready: 'جهازك جاهز. تعالى استلمه من الفرع.',
};

export function Rail({ status }: { status: string }) {
  const at = railAt(status);
  return <ol className="qrail" aria-label="مراحل الإصلاح">{RAIL.map(([n], i) => <li key={n} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
    <i>{i < at || status === 'ready' && i === at ? <LuCheck aria-hidden="true" /> : i + 1}</i><span>{n}</span></li>)}</ol>;
}

function Ago({ at }: { at: number }) {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 5000); return () => clearInterval(id); }, []);
  if (!at) return <>…</>;
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return <>{s < 8 ? 'دلوقتي' : s < 60 ? `من ${s} ثانية` : `من ${Math.floor(s / 60)} دقيقة`}</>;
}

type P = { rows: any[]; mine: string; save: (ref: string) => void; at: number; busy: boolean; refresh: () => void; find: (e: React.FormEvent<HTMLFormElement>) => void; miss: string; clearMiss: () => void; ask: (text: string) => string };

// "الطابور": built for a customer who opens it every few minutes: live status first, then where they stand, then the whole board.
export default function Queue({ rows, mine, save, at, busy, refresh, find, miss, clearMiss, ask }: P) {
  const me = rows.find(r => r.ref === mine);
  const [perm, setPerm] = useState('none');
  useEffect(() => { if ('Notification' in window) setPerm(Notification.permission); }, []);
  const allow = async () => { try { setPerm(await Notification.requestPermission()); } catch {} };
  const inGroup = (g: typeof GROUPS[number]) => rows.filter(r => (g.statuses as readonly string[]).includes(r.status));
  const lanes = (['work', 'wait', 'check', 'ready'] as const).map(k => GROUPS.find(g => g.key === k)!).map(g => ({ g, items: inGroup(g).sort((a, b) => (a.turn ?? 1e9) - (b.turn ?? 1e9)) })).filter(l => l.items.length);
  const myGroup = me && groupOf(me.status);
  const ahead = me?.turn != null ? me.turn - 1 : null;
  const waits = rows.filter(r => r.turn != null).length;

  return <div className="ql">
    <PageHero icon={LuListOrdered} title="الطابور" sub="بيتحدّث لوحده، مش محتاج تعمل ريفريش.">
      <button type="button" className={'qlive tab' + (busy ? ' spin' : '')} onClick={refresh} aria-label="حدّث دلوقتي"><i aria-hidden="true" /><span>مباشر · <Ago at={at} /></span><LuRefreshCw aria-hidden="true" /></button>
    </PageHero>

    {me ? <section className={'qme' + (me.status === 'ready' ? ' ready' : '')} aria-live="polite" data-rv>
      <div className="qme-top"><div><small>جهازك · إيصال {num(me)}</small><h2><bdi>{me.device}</bdi></h2></div>
        <span className="chip" style={{ borderColor: myGroup?.color }}><i style={{ background: myGroup?.color }} />{AR[me.status]}</span></div>
      {me.status === 'ready'
        ? <div className="qme-big done"><LuCircleCheck aria-hidden="true" /><b>جهازك جاهز</b><span>تعالى استلمه من الفرع</span></div>
        : ahead === 0 ? <div className="qme-big"><b>جهازك هو الجاي</b><span>أول ما الفني يفضى هيبدأ فيه</span></div>
        : ahead != null ? <div className="qme-big"><small>قدامك</small><b>{ahead}</b><span>{ahead === 1 ? 'جهاز واحد' : ahead === 2 ? 'جهازين' : 'أجهزة'}</span></div>
        : null}
      <Rail status={me.status} />
      <p className="qme-say">{SAY[me.status]}</p>
      <dl className="qme-dl"><div><dt>التكلفة</dt><dd>{me.price == null ? 'بعد الفحص' : <bdi>{money(me.price)}</bdi>}</dd></div><div><dt>رقم دورك</dt><dd>{me.turn ?? 'جاهز'}{me.turn != null && <small> من {waits}</small>}</dd></div></dl>
      <div className="qme-acts">
        <a className="qme-wa" data-snd href={ask(quick(me.device, num(me))[0].text)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />اسأل عن جهازي</a>
        {perm === 'default' && <button type="button" className="tab qme-b" onClick={allow}><LuBell aria-hidden="true" />نبّهني لو الحالة اتغيرت</button>}
        {perm === 'granted' && <span className="qme-on"><LuBellRing aria-hidden="true" />التنبيه شغال</span>}
        <button type="button" className="tab qme-b" onClick={() => save('')}>جهاز تاني</button>
      </div></section>
      : <section className="qfind" data-rv>
        <h2>هو ده دورك؟</h2><p>اكتب رقم الإيصال أو دوس على جهازك من القايمة تحت.</p>
        <form onSubmit={find}><input name="n" inputMode="numeric" autoComplete="off" enterKeyHint="search" placeholder="رقم الإيصال" aria-label="رقم الإيصال" required onChange={clearMiss} /><button><LuSearch aria-hidden="true" />شوف</button></form>
        {miss && <p className="miss">مفيش جهاز بالرقم <bdi dir="ltr">{miss}</bdi> في الطابور حاليًا. اتأكد من رقم الإيصال أو راجعنا في الفرع.</p>}
      </section>}

    <div className="qpipe" role="list" aria-label="الأجهزة في كل مرحلة">{GROUPS.map(g => <div key={g.key} role="listitem" className={myGroup?.key === g.key ? 'here' : ''} style={{ ['--c' as any]: g.color }}><b>{inGroup(g).length}</b><span>{g.label}</span><i aria-hidden="true" /></div>)}</div>

    {!rows.length && <p className="ql-hint">مفيش أجهزة في الطابور دلوقتي.</p>}
    {lanes.map(({ g, items }) => <section key={g.key} className="lane" style={{ ['--c' as any]: g.color }} data-rv>
      <h2><i aria-hidden="true" />{g.label}<em>{items.length}</em></h2>
      <ul>{items.map(r => <li key={r.ref}><button type="button" className={'lrow' + (r.ref === mine ? ' mine' : '')} aria-pressed={r.ref === mine} onClick={() => { save(r.ref === mine ? '' : r.ref); if (r.ref !== mine) scrollTo({ top: 0, behavior: 'smooth' }); }}>
        <span className="lnum">{r.turn ?? <LuCircleCheck aria-label="جاهز" />}</span>
        <span className="ldesc"><b><bdi>{r.device}</bdi></b><small><bdi>{r.work || SAY[r.status]}</bdi></small></span>
        <span className="lside">{r.ref === mine ? <u>جهازك</u> : <em>{AR[r.status]}</em>}</span></button></li>)}</ul></section>)}
  </div>;
}
