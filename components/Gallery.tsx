'use client';
import { useEffect, useRef, useState } from 'react';
import { LuVolume2, LuVolumeX, LuImageOff, LuImages } from 'react-icons/lu';
import { db, when } from '@/lib/db';
import { cld } from '@/lib/cloud';
import { BEFORE_AFTER, getPref, setPref, unlock } from '@/lib/voice';
import { useVoice, Caption } from './useVoice';
import { Loader, PageHero } from './ui';

// "قبل وبعد": real jobs from the shop. The sliding line reveals the repaired device over the photo of how it arrived.
export function Compare({ before, after, device }: { before: string; after: string; device: string }) {
  const box = useRef<HTMLDivElement>(null), [p, setP] = useState(50), [anim, setAnim] = useState(false), [bad, setBad] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el || !('IntersectionObserver' in window)) return;
    const timers: any[] = [];
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect(); setAnim(true);
      [[300, 82], [1000, 18], [1700, 50]].forEach(([ms, v]) => timers.push(setTimeout(() => setP(v), ms))); timers.push(setTimeout(() => setAnim(false), 2300));
    }, { threshold: 0.6 });
    io.observe(el); return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, []);
  const move = (x: number) => { const r = box.current!.getBoundingClientRect(); setP(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100))); };
  if (bad) return <div className="ba-img ba-bad"><LuImageOff aria-hidden="true" />الصورة مش بتفتح</div>;
  return <div ref={box} className={'ba-img' + (anim ? ' anim' : '')} style={{ ['--p' as any]: p + '%' }} role="slider" tabIndex={0} aria-label={'قبل وبعد: ' + device} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)}
    onPointerDown={e => { setAnim(false); e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX); }}
    onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e.clientX); }}
    onKeyDown={e => { if (e.key === 'ArrowLeft') setP(v => Math.min(100, v + 5)); if (e.key === 'ArrowRight') setP(v => Math.max(0, v - 5)); }}>
    <img src={cld(before, 900)} alt={'قبل: ' + device} loading="lazy" draggable={false} onError={() => setBad(true)} />
    <img className="ba-top" src={cld(after, 900)} alt={'بعد: ' + device} loading="lazy" draggable={false} onError={() => setBad(true)} />
    <span className="ba-tag ba-a">بعد</span><span className="ba-tag ba-b">قبل</span>
    <i className="ba-line" aria-hidden="true"><b /></i>
  </div>;
}

export default function Gallery({ active }: { active: boolean }) {
  const [rows, setRows] = useState<any[] | null>(null), [failed, setFailed] = useState(false), [has, setHas] = useState(false), [snd, setSnd] = useState(false);
  const voice = useVoice(BEFORE_AFTER), played = useRef(false);
  useEffect(() => {
    db.rpc('public_gallery').then(({ data, error }) => { if (error) setFailed(true); else setRows(data || []); });
    fetch(BEFORE_AFTER[0].src, { method: 'HEAD' }).then(r => setHas(r.ok && (r.headers.get('content-type') || '').includes('audio'))).catch(() => {});
    setSnd(getPref() === 'on');
  }, []);
  // The comment plays once, the first time the tab is opened, if the visitor chose sound.
  useEffect(() => { if (active && has && rows?.length && snd && !played.current) { played.current = true; const id = setTimeout(voice.play, 500); return () => clearTimeout(id); } }, [active, has, rows, snd]);
  useEffect(() => { if (!active) voice.stop(); }, [active]);
  const toggle = () => { if (snd) { voice.stop(); setPref('off'); setSnd(false); } else { setPref('on'); unlock(); setSnd(true); voice.play(); } };
  if (!rows) return failed ? <p role="alert" className="fail">مقدرناش نحمّل الشغل، جرّب تاني بعد شوية.</p> : <Loader />;
  return <div className="ba">
    <PageHero icon={LuImages} title="قبل وبعد" sub="شغل حقيقي طلع من عندنا. حرّك الخط وشوف الفرق بنفسك.">
      {rows.length > 0 && <span className="phero-stat"><b>{rows.length}</b>جهاز اتصلح</span>}
      {has && <button type="button" className="ba-snd" onClick={toggle} aria-pressed={snd} aria-label={snd ? 'اقفل الصوت' : 'شغّل الصوت'}>{snd ? <LuVolume2 aria-hidden="true" /> : <LuVolumeX aria-hidden="true" />}</button>}
    </PageHero>
    <Caption v={voice} className="ba-cap" />
    {!rows.length && <p className="ba-empty">لسه مفيش شغل معروض. هنضيف هنا أول ما نخلّص.</p>}
    <div className="ba-list">{rows.map(r => <article key={r.id} className="card ba-card">
      <Compare before={r.before_url} after={r.after_url} device={r.device} />
      <div className="ba-info"><h2><bdi>{r.device}</bdi></h2>{r.work && <p>{r.work}</p>}<small>{when(r.done_at).split('،')[0]}</small></div></article>)}</div>
  </div>;
}
