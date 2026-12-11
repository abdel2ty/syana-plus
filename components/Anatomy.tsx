'use client';
import { useEffect, useState } from 'react';
import Blueprint, { NAMES } from './Blueprint';
const INFO: Record<string,[string,string]> = {
  'الشاشة': ['زجاج اللمس وشاشة العرض.', 'كسر، خطوط، اللمس مش شغال.'],
  'الكاميرا': ['العدسات والفلاش.', 'صورة مشوشة أو سودا.'],
  'البوردة': ['مخ الموبايل: المعالج والذاكرة والشبكة.', 'مش بيفتح، سخونة، مفيش شبكة.'],
  'البطارية': ['مصدر الطاقة بتاع الجهاز.', 'بتفصل بسرعة أو منفوخة.'],
  'السماعة': ['سماعة المكالمات والسماعة الخارجية.', 'الصوت واطي أو مشوش.'],
  'الشحن والمايك': ['منفذ الشحن والمايك وموتور الهزاز.', 'الشحن بيقطع، محدش سامعك.'],
};
const TIPS = ['بلاش تسيب الموبايل في الشمس أو في العربية.', 'لو الموبايل وقع في مية: اقفله وما تشحنوش، وهاته بسرعة.', 'البطارية المنفوخة خطر، ما تضغطش عليها ولا تشحنها.', 'اعمل نسخة من صورك قبل أي صيانة.', 'استخدم شاحن وكابل أصليين، ده بيحمي البطارية وبوردة الشحن.'];
export default function Anatomy({ ask, dev }: { ask: (t: string) => string; dev: string }) {
  const [on, setOn] = useState(NAMES[0]);
  return <div className="card anatomy" data-rv><h2>موبايلك من جوه</h2><p className="sub">اضغط على أي رقم في الرسم.</p>
    <Blueprint active={on} onPick={setOn}/>
    <div className="bp-keys">{NAMES.map((n,i) => <button type="button" key={n} aria-pressed={on===n} onClick={() => setOn(n)}><b>{i+1}</b>{n}</button>)}</div>
    <div className="an-info" key={on}><h3>{on}</h3><p>{INFO[on][0]}</p><small>أعطال شائعة: {INFO[on][1]}</small>
      <a className="pick" data-snd href={ask('عندي مشكلة في ' + on + ' ' + dev)} target="_blank" rel="noreferrer">استفسار عن {on}</a></div></div>;
}
export function Tip() {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI(v => (v + 1) % TIPS.length), 9000); return () => clearInterval(id); }, []);
  return <div className="card tipcard" data-rv><small>نصيحة الفني</small><p key={i} aria-live="polite">{TIPS[i]}</p></div>;
}
