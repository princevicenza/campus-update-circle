import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Temporary diagnostic: read Brevo's delivery events for the signed-in user's
// own email address. Remove after debugging digest delivery.
export const checkMyDigestDelivery = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const BREVO_API_KEY = process.env['BREVO_API_KEY'];
    if (!BREVO_API_KEY) throw new Error('mail not configured');
    const email = String(context.claims['email'] ?? '');
    if (!email) throw new Error('no email on account');
    const res = await fetch(
      `https://api.brevo.com/v3/smtp/statistics/events?limit=10&email=${encodeURIComponent(email)}`,
      { headers: { 'api-key': BREVO_API_KEY } },
    );
    const body = await res.text();
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${body}`);
    const data = JSON.parse(body) as { events?: { event: string; subject: string; date: string; reason?: string }[] };
    return (data.events ?? []).map((e) => ({ event: e.event, subject: e.subject, date: e.date, reason: e.reason ?? '' }));
  });
