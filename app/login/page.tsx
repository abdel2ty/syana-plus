'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/ui';
import { db, run, values } from '@/lib/db';
export default function Login() {
  const [busy, setBusy] = useState(false);
  return <div className="auth"><aside className="auth-brand" aria-hidden="true"><img src="/logo-light.png" alt=""/><p>الأجهزة والطابور والحسابات كلها في مكان واحد.</p></aside>
    <div className="auth-card"><Logo/><h1>دخول الإدارة</h1>
    <form onSubmit={async e => { const v = values(e); setBusy(true);
      if (await run(db.auth.signInWithPassword(v))) location.href = '/admin'; else setBusy(false); }}>
      <label>الإيميل<input name="email" type="email" dir="ltr" inputMode="email" autoComplete="username" required/></label>
      <label>الباسورد<input name="password" type="password" dir="ltr" autoComplete="current-password" required/></label>
      <button disabled={busy}>{busy ? 'بندخّلك…' : 'دخول'}</button></form>
    <Link className="auth-back" href="/">ارجع للرئيسية</Link></div></div>;
}
