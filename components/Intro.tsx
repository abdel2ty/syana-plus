'use client';
import { useEffect, useState } from 'react';
import { LuChevronsUp, LuVolume2, LuVolumeX } from 'react-icons/lu';
import { getPref, setPref, type Pref } from '@/lib/voice';
// Calm opening: the logo settles in, then the tagline and the buttons fade up. The site has sound, so the visitor chooses first.
export default function Intro({ leaving, onEnter }: { leaving: boolean; onEnter: (sound: boolean) => void }) {
  const [pref, setP] = useState<Pref>(null), [ready, setReady] = useState(false);
  useEffect(() => { setP(getPref()); setReady(true); }, []);
  const toggle = () => { const n = pref === 'on' ? 'off' : 'on'; setPref(n); setP(n); };
  return <div className={'opening' + (leaving ? ' out' : '')} role="dialog" aria-label="مرحبًا">
    <div className="op-main">
      <div className="op-logo"><img src="/logo-light.png" alt="صيانة بلس" /><i className="plus-shine" aria-hidden="true" /></div>
      <p className="op-tag">تابع حالة جهازك خطوة بخطوة.</p>
      {ready && (pref === null
        ? <div className="op-ask">
            <p className="op-note"><LuVolume2 aria-hidden="true" />الموقع فيه مؤثرات صوتية وتعليق صوتي. تحب تسمعها؟</p>
            <button className="op-btn" data-snd="ok" onClick={() => { setPref('on'); onEnter(true); }}><LuVolume2 aria-hidden="true" />ادخل بالصوت</button>
            <button className="op-btn ghost" onClick={() => { setPref('off'); onEnter(false); }}><LuVolumeX aria-hidden="true" />ادخل من غير صوت</button>
          </div>
        : <div className="op-ask">
            <button className="op-btn" data-snd="ok" onClick={() => onEnter(pref === 'on')}>ادخل<LuChevronsUp aria-hidden="true" /></button>
            <button className="op-chip" onClick={toggle} aria-pressed={pref === 'on'}>{pref === 'on' ? <LuVolume2 aria-hidden="true" /> : <LuVolumeX aria-hidden="true" />}الصوت: {pref === 'on' ? 'شغال' : 'مقفول'}</button>
          </div>)}
    </div>
  </div>;
}
