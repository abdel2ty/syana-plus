'use client';
import { useEffect, useState } from 'react';
import Screwdriver3D from './Screwdriver3D';
import { AR, money } from '@/lib/db';
export const Loader = () => <div className="loader" role="status"><img className="loader-logo" src="/logo.png" alt="صيانة بلس"/><Screwdriver3D/><p>جارٍ التحميل…</p></div>;
// Put your logo file at public/logo.png, then replace the text with <img src="/logo.png" alt="صيانة بلس"/>
export const Logo = () => <img className="brand logo" src="/logo.png" alt="صيانة بلس"/>;
export function Count({to}:{to:number}) {
  return <>{money(to)}</>;
}
const flow = ['received','diagnosing','awaiting_approval','queued','in_progress','testing','ready','delivered'];
export function Steps({status}:{status:string}) {
  const at = flow.indexOf(status === 'awaiting_parts' ? 'queued' : status);
  if (at < 0) return null;
  return <ol className="steps">{flow.map((s,i) => <li key={s} className={i<at?'done':i===at?'now':''}>{AR[s]}</li>)}</ol>;
}
