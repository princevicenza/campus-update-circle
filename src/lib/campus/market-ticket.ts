// Campulse → Market handoff ticket: base64url(JSON payload) + "." + base64url(HMAC-SHA256 of the encoded payload).
export const MARKET_URL = 'https://market.mycampulse.app';
export const MARKET_TICKET_SECONDS = 60;
export type MarketPayload = { email: string; name: string; iat: number; exp: number };
const enc = new TextEncoder();
const b64u = (b: Uint8Array) => { let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export function marketPayload(email: string, name: string, now = Math.floor(Date.now() / 1000)): MarketPayload {
  return { email, name, iat: now, exp: now + MARKET_TICKET_SECONDS };
}
export async function signMarketTicket(p: MarketPayload, secret: string) {
  const body = b64u(enc.encode(JSON.stringify(p)));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  return `${body}.${b64u(sig)}`;
}
export const marketBridgeUrl = (ticket: string) => `${MARKET_URL}/bridge?ticket=${encodeURIComponent(ticket)}`;
