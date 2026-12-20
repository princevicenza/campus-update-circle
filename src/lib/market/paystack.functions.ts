import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const ALLOWED_ORIGINS = [
  'https://mycampulse.app',
  'https://www.mycampulse.app',
  'https://market.mycampulse.app',
  'https://campus-update-circle.lovable.app',
];

function safeOrigin(origin: string): string | null {
  let o: string;
  try {
    o = new URL(origin).origin;
  } catch {
    return null;
  }
  if (ALLOWED_ORIGINS.includes(o)) return o;
  if (/^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.lovable\.app$/.test(o)) return o;
  if (/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(o)) return o;
  if (/^http:\/\/localhost:\d+$/.test(o) || /^http:\/\/127\.0\.0\.1:\d+$/.test(o)) return o;
  return null;
}

const MarketInitInput = z.object({
  email: z.string().trim().email().max(200),
  amountNaira: z.number().int().min(100).max(5000000),
  meetupZone: z.string().trim().min(2).max(200),
  deliveryMode: z.enum(['pickup', 'runner']),
  origin: z.string().url().max(200),
});

type InitResult = { url: string; reference: string } | { error: string };

export const initializeMarketPayment = createServerFn({ method: 'POST' })
  .inputValidator((data) => MarketInitInput.parse(data))
  .handler(async ({ data }): Promise<InitResult> => {
    const key = process.env['PAYSTACK_SECRET_KEY'] || process.env['STRIPE_LIVE_API_KEY'];
    if (!key) {
      return {
        error:
          'Paystack is not configured on this server yet (missing PAYSTACK_SECRET_KEY). Use Demo wallet to test escrow checkout.',
      };
    }

    const origin = safeOrigin(data.origin);
    if (!origin) {
      return { error: 'Invalid origin for Paystack checkout.' };
    }

    const reference = `mkt_${crypto.randomUUID()}`;
    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: data.email,
        amount: data.amountNaira * 100,
        currency: 'NGN',
        reference,
        callback_url: `${origin}/market/callback`,
        metadata: {
          market_reference: reference,
          meetup_zone: data.meetupZone,
          delivery_mode: data.deliveryMode,
        },
      }),
    });

    const json = (await res.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string };
    };

    if (!res.ok || !json.status || !json.data?.authorization_url) {
      return {
        error: json.message || 'Could not start Paystack checkout. Please try again.',
      };
    }

    return { url: json.data.authorization_url, reference };
  });

type VerifyResult =
  | { ok: true; reference: string; amountNaira: number }
  | { ok: false; error: string };

export const verifyMarketPayment = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        reference: z.string().trim().min(5).max(120),
        expectedAmountNaira: z.number().int().min(100).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<VerifyResult> => {
    const key = process.env['PAYSTACK_SECRET_KEY'] || process.env['STRIPE_LIVE_API_KEY'];
    if (!key) {
      return { ok: false, error: 'Paystack is not configured on this server.' };
    }

    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(data.reference)}`,
      {
        headers: { Authorization: `Bearer ${key}` },
      },
    );

    const json = (await res.json()) as {
      status?: boolean;
      data?: { status?: string; amount?: number };
    };

    if (!res.ok || !json.status || json.data?.status !== 'success') {
      return {
        ok: false,
        error:
          'Payment could not be verified. If money left your account, keep your reference and contact support.',
      };
    }

    const paidNaira = Math.round((json.data.amount ?? 0) / 100);
    if (
      typeof data.expectedAmountNaira === 'number' &&
      paidNaira < data.expectedAmountNaira
    ) {
      return {
        ok: false,
        error: 'The paid amount did not match the order total.',
      };
    }

    return { ok: true, reference: data.reference, amountNaira: paidNaira };
  });
