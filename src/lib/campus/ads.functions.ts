import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { adPrice, type AdPlacement } from './data';

const AdInput = z.object({
  business: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  headline: z.string().trim().min(3).max(120),
  body: z.string().trim().min(10).max(500),
  image_path: z.string().trim().max(300).regex(/^[a-zA-Z0-9._/-]+$/).refine((v) => !v.includes('..')).or(z.literal('')),
  link_url: z.string().trim().max(500).refine((v) => !v || v.startsWith('https://'), 'Link must start with https://'),
  placement: z.enum(['top', 'bottom']),
  weeks: z.number().int().min(1).max(12),
  origin: z.string().url().max(200),
});

const ALLOWED_ORIGINS = ['https://mycampulse.app', 'https://www.mycampulse.app', 'https://campus-update-circle.lovable.app'];
function safeOrigin(origin: string): string | null {
  let o: string;
  try { o = new URL(origin).origin; } catch { return null; }
  if (ALLOWED_ORIGINS.includes(o)) return o;
  if (/^https:\/\/[a-z0-9-]+--db0c873b-2dee-4dbb-b02a-24ec4a180eb2\.lovable\.app$/.test(o)) return o;
  if (/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(o) || o === 'http://localhost:8080') return o;
  return null;
}

type AdResult = { url: string } | { error: string };

export const initializeAdPayment = createServerFn({ method: 'POST' })
  .inputValidator((data) => AdInput.parse(data))
  .handler(async ({ data }): Promise<AdResult> => {
    const key = process.env['STRIPE_LIVE_API_KEY'];
    if (!key) return { error: 'Payments are not configured yet. Please use the contact form instead.' };
    const origin = safeOrigin(data.origin);
    if (!origin) return { error: 'Payments can only be started from mycampulse.app.' };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const reference = `ad_${crypto.randomUUID()}`;
    const amount = adPrice(data.placement as AdPlacement, data.weeks);
    const { error } = await supabaseAdmin.from('ads').insert({
      business: data.business,
      email: data.email,
      headline: data.headline,
      body: data.body,
      image_url: data.image_path,
      link_url: data.link_url,
      placement: data.placement,
      weeks: data.weeks,
      amount,
      reference,
    });
    if (error) return { error: 'Could not save your advert. Please try again.' };
    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: data.email,
        amount: amount * 100,
        currency: 'NGN',
        reference,
        callback_url: `${origin}/advertise/callback`,
        metadata: { ad_reference: reference, business: data.business },
      }),
    });
    const json = (await res.json()) as { status: boolean; data?: { authorization_url: string } };
    if (!res.ok || !json.status || !json.data?.authorization_url) {
      await supabaseAdmin.from('ads').update({ status: 'rejected' }).eq('reference', reference);
      return { error: 'Could not start the payment. Please try again.' };
    }
    return { url: json.data.authorization_url };
  });

type VerifyResult = { ok: true } | { error: string };

export const verifyAdPayment = createServerFn({ method: 'POST' })
  .inputValidator((data) => z.object({ reference: z.string().trim().min(5).max(100) }).parse(data))
  .handler(async ({ data }): Promise<VerifyResult> => {
    const key = process.env['STRIPE_LIVE_API_KEY'];
    if (!key) return { error: 'Payments are not configured yet.' };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: ad } = await supabaseAdmin.from('ads').select('*').eq('reference', data.reference).maybeSingle();
    if (!ad) return { error: 'We could not find this advert.' };
    if (ad.status === 'active') return { ok: true };
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(data.reference)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const json = (await res.json()) as { status: boolean; data?: { status: string; amount: number } };
    if (!res.ok || !json.status || json.data?.status !== 'success') {
      return { error: 'Your payment could not be verified. If money left your account, contact us with your payment reference.' };
    }
    if (json.data.amount !== ad.amount * 100) {
      await supabaseAdmin.from('ads').update({ status: 'rejected' }).eq('id', ad.id);
      return { error: 'The paid amount did not match the advert price. Please contact us.' };
    }
    const starts = new Date();
    const ends = new Date(starts.getTime() + ad.weeks * 7 * 24 * 60 * 60 * 1000);
    await supabaseAdmin
      .from('ads')
      .update({ status: 'active', starts_at: starts.toISOString(), ends_at: ends.toISOString() })
      .eq('id', ad.id);
    return { ok: true };
  });
