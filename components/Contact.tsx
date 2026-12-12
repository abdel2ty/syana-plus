'use client';
import { wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import { hello } from '@/lib/msgs';
export default function Contact() {
  const s = useShop();
  return <a className="chat" href={wa(s.whatsapp,hello)} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1zM8.5 10h7M8.5 14h4"/></svg>واتساب {s.contact_name}</a>;
}
