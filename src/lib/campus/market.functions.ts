import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { marketPayload, signMarketTicket, marketBridgeUrl, MARKET_URL } from './market-ticket';

// Signs a 60-second Market sign-in ticket for the current verified user.
export const createMarketTicket = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const secret = process.env['CAMPULSE_BRIDGE_SECRET'];
    if (!secret) return { url: MARKET_URL };
    const { data: u } = await context.supabase.auth.getUser();
    const user = u.user;
    if (!user?.email || !user.email_confirmed_at) return { url: MARKET_URL };
    const { data: prof } = await context.supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle();
    const ticket = await signMarketTicket(marketPayload(user.email.toLowerCase(), (prof?.display_name ?? '').slice(0, 80)), secret);
    return { url: marketBridgeUrl(ticket) };
  });
