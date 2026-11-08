// Server-only web push sender. Import dynamically inside handlers.
import { buildPushPayload } from '@block65/webcrypto-web-push';
import type { SupabaseClient } from '@supabase/supabase-js';
import { VAPID_PUBLIC_KEY } from './push';

export type PushBody = { title: string; body: string; url: string; tag?: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function pushToUsers(admin: SupabaseClient<any>, userIds: string[], msg: PushBody) {
  const ids = [...new Set(userIds)].slice(0, 2000);
  if (!ids.length) return 0;
  const privateKey = process.env['VAPID_PRIVATE_KEY'];
  if (!privateKey) throw new Error('VAPID_PRIVATE_KEY missing');
  const vapid = { subject: 'mailto:hello@mycampulse.app', publicKey: VAPID_PUBLIC_KEY, privateKey };
  let sent = 0;
  for (let i = 0; i < ids.length; i += 200) {
    const { data: subs } = await admin.from('push_subscriptions').select('endpoint,p256dh,auth').in('user_id', ids.slice(i, i + 200));
    await Promise.all((subs ?? []).map(async (s: { endpoint: string; p256dh: string; auth: string }) => {
      try {
        const payload = await buildPushPayload(
          { data: JSON.stringify(msg), options: { ttl: 3600, urgency: 'high' } },
          { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } },
          vapid,
        );
        const res = await fetch(s.endpoint, payload);
        if (res.status === 404 || res.status === 410) await admin.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        else if (res.ok) sent++;
      } catch (e) { console.error('push failed', e); }
    }));
  }
  return sent;
}
