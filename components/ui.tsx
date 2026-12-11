'use client';
import { useEffect, useState } from 'react';
import Screwdriver3D from './Screwdriver3D';
import { AR, money } from '@/lib/db';
export const Loader = () => <div className="loader" role="status"><img className="loader-logo" src="/logo-light.png" alt="صيانة بلس"/><Screwdriver3D/><p>جارٍ التحميل…</p></div>;
// Put your logo file at public/logo-light.png, then replace the text with <img src="/logo-light.png" alt="صيانة بلس"/>
export const Logo = () => <img className="brand logo" src="/logo-light.png" alt="صيانة بلس"/>;
export function Count({to}:{to:number}) {
  return <>{money(to)}</>;
}
const STAGE: Record<string,number> = {received:0,diagnosing:0,awaiting_approval:1,queued:2,awaiting_parts:2,in_progress:2,testing:2,ready:3,delivered:4};
export function Steps({status}:{status:string}) {
  const at = STAGE[status];
  if (at === undefined) return null;
  return <ol className="steps">{['استلمناه','السعر','الإصلاح','جاهز'].map((s,i) => <li key={s} className={i<at?'done':i===at?'now':''}>{s}</li>)}</ol>;
}
