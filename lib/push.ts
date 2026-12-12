'use client';
import { db } from './db';

const KEY = process.env.NEXT_PUBLIC_VAPID_KEY;
const bytes = (s: string) => Uint8Array.from(atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// Registers this device once. It keeps receiving with the app closed, even after logging out.
export async function enablePush() {
  if (!KEY || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(KEY) });
  const j = sub.toJSON();
  const { error } = await db.from('push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth });
  if (error) console.error(error);
  return !error;
}
