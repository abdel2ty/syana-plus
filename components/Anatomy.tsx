'use client';
import { useEffect, useState } from 'react';
import Exploded from './Exploded';
const LAYERS = [
  { n: 'الشاشة', what: 'زجاج اللمس وشاشة العرض، وهي أكتر حاجة بتتكسر.', bad: 'كسر، خطوط، اللمس مش شغال.' },
  { n: 'البطارية', what: 'مصدر الطاقة بتاع الجهاز، جوّه الهيكل المعدني.', bad: 'بتفصل بسرعة، منفوخة، الشحن بطيء.' },
  { n: 'البوردة', what: 'مخ الموبايل: المعالج والذاكرة وشرائح الشحن والشبكة.', bad: 'مش بيفتح، سخونة، مفيش شبكة.' },
  { n: 'الكاميرا والمنافذ', what: 'عدسات الكاميرا ومنفذ الشحن والسماعة والمايك.', bad: 'صورة مشوشة، الشحن بيقطع، الصوت واطي.' },
  { n: 'الضهر', what: 'الزجاج الخلفي وملف الشحن اللاسلكي.', bad: 'ضهر مكسور أو مرفوع.' },
];
const TIPS = ['بلاش تسيب الموبايل في الشمس أو في العربية.', 'لو الموبايل وقع في مية: اقفله وما تشحنوش، وهاته بسرعة.', 'البطارية المنفوخة خطر، ما تضغطش عليها ولا تشحنها.', 'اعمل نسخة من صورك قبل أي صيانة.', 'استخدم شاحن وكابل أصليين، ده بيحمي البطارية وبوردة الشحن.'];
export default function Anatomy({ ask, dev }: { ask: (t: string) => string; dev: string }) {
  const [on, setOn] = useState(LAYERS[0].n), cur = LAYERS.find(l => l.n === on) || LAYERS[0];
  return <div className="card anatomy" data-rv><h2>جوّه موبايلك</h2><p className="sub">اضغط على أي طبقة وشوف بتعمل إيه.</p>
    <div className="an-grid"><Exploded names={LAYERS.map(l => l.n)} active={on} onPick={setOn}/>
      <div className="an-info"><h3>{cur.n}</h3><p>{cur.what}</p><small>أعطال شائعة: {cur.bad}</small>
        <a className="pick" data-snd href={ask('عندي مشكلة في ' + cur.n + ' ' + dev)} target="_blank" rel="noreferrer">استفسار عن {cur.n}</a></div></div></div>;
}
export function Tip() {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI(v => (v + 1) % TIPS.length), 9000); return () => clearInterval(id); }, []);
  return <div className="card tipcard" data-rv><small>نصيحة الفني</small><p key={i} aria-live="polite">{TIPS[i]}</p></div>;
}
