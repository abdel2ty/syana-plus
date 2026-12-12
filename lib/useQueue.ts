'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from './db';
// The public queue, kept fresh: every 20 s while the page is open, and straight away when the customer comes back to the tab (they check often).
export function useQueue(every = 20000) {
  const [rows, set] = useState<any[] | null>(null), [failed, setFailed] = useState(false), [at, setAt] = useState(0), [busy, setBusy] = useState(false);
  const last = useRef(0);
  const load = useCallback(async () => {
    last.current = Date.now(); setBusy(true);
    const { data, error } = await db.rpc('public_queue');
    setFailed(!!error); if (!error) { set(data); setAt(Date.now()); }
    setBusy(false);
  }, []);
  useEffect(() => {
    load();
    const tick = setInterval(() => { if (!document.hidden) load(); }, every);
    const back = () => { if (!document.hidden && Date.now() - last.current > 3000) load(); };
    document.addEventListener('visibilitychange', back); addEventListener('focus', back); addEventListener('online', back);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', back); removeEventListener('focus', back); removeEventListener('online', back); };
  }, [load, every]);
  return { rows, failed, at, busy, refresh: load };
}
