'use client';
import { LuChevronsUp } from 'react-icons/lu';
// Calm opening: the logo settles in, then the tagline and the button fade up. Nothing loops.
export default function Intro({ leaving, onEnter }: { leaving: boolean; onEnter: () => void }) {
  return <div className={'opening' + (leaving ? ' out' : '')} role="dialog" aria-label="مرحبًا">
    <div className="op-main">
      <div className="op-logo"><img src="/logo-light.png" alt="صيانة بلس" /><i className="plus-shine" aria-hidden="true" /></div>
      <p className="op-tag">تابع حالة جهازك خطوة بخطوة.</p>
      <button className="op-btn" data-snd="ok" onClick={onEnter}>ادخل<LuChevronsUp aria-hidden="true" /></button>
    </div>
  </div>;
}
