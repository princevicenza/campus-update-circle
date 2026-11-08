// Browser-safe web push helpers. The public VAPID key is not secret.
import { registerAppWorker } from './app-sw';
export const VAPID_PUBLIC_KEY = 'BP0GVlwlutAzNYTXksEZnVB3YErM4YChwffPpHfxuzXJ4uO3kZH7XpN3GhMXU3JafPLIurol4cQYcurEojluUDk';
export const PUSH_SW = '/push-sw.js';

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function keyBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export async function subscribePush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Notifications are blocked. Allow them in your browser or phone settings.' : 'Permission not given.');
  // On the live site the offline worker also carries alerts; elsewhere use the alerts-only worker.
  const reg = (await registerAppWorker()) ?? await navigator.serviceWorker.register(PUSH_SW);
  await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) });
  const j = sub.toJSON();
  return { endpoint: sub.endpoint, p256dh: j.keys?.['p256dh'] ?? '', auth: j.keys?.['auth'] ?? '' };
}

export async function currentPush() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return (await reg?.pushManager.getSubscription()) ?? null;
}
