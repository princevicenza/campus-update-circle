import { describe, it, expect } from 'vitest';
import { marketPayload, signMarketTicket, marketBridgeUrl } from '@/lib/campus/market-ticket';
import { createHmac } from 'node:crypto';
describe('Market ticket', () => {
  it('expires 60 seconds after issue', () => { const p = marketPayload('a@b.co', 'A', 1000); expect(p.iat).toBe(1000); expect(p.exp).toBe(1060); });
  it('signs base64url payload with HMAC-SHA256', async () => {
    const p = marketPayload('a@b.co', 'Ade', 1000); const t = await signMarketTicket(p, 'k');
    const [body, sig] = t.split('.');
    expect(JSON.parse(Buffer.from(body!, 'base64url').toString())).toEqual(p);
    expect(sig).toBe(createHmac('sha256', 'k').update(body!).digest('base64url'));
  });
  it('points at market bridge', () => { expect(marketBridgeUrl('x.y')).toBe('https://market.mycampulse.app/bridge?ticket=x.y'); });
});
