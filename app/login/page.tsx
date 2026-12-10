'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/ui';
import { db, run, values } from '@/lib/db';
export default function Login() {
  const [busy, setBusy] = useState(false);
  return <div className="auth"><aside className="auth-brand" aria-hidden="true"><img src="/logo-white.png" alt=""/><p>إدارة الأجهزة والطابور والحسابات في مكان واحد.</p></aside>
    <div className="auth-card"><Logo/><h1>دخول الإدارة</h1>
    <form onSubmit={async e => { const v = values(e); setBusy(true);
      if (await run(db.auth.signInWithPassword(v))) location.href = '/admin'; else setBusy(false); }}>
      <label>البريد الإلكتروني<input name="email" type="email" dir="ltr" inputMode="email" autoComplete="username" required/></label>
      <label>كلمة المرور<input name="password" type="password" dir="ltr" autoComplete="current-password" required/></label>
      <button disabled={busy}>{busy ? 'جارٍ الدخول…' : 'دخول'}</button></form>
    <Link className="auth-back" href="/">العودة للصفحة الرئيسية</Link></div></div>;
}
