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

const PayoutInput = z.object({
  orderId: z.string().trim().min(2).max(120),
  amountNaira: z.number().int().min(100).max(5000000),
  bankName: z.string().trim().min(2).max(100),
  accountNumber: z.string().trim().min(10).max(10),
  accountName: z.string().trim().min(2).max(150),
});

type PayoutResult =
  | { ok: true; transferCode: string; status: string }
  | { ok: false; error: string };

export const triggerSellerPayout = createServerFn({ method: 'POST' })
  .inputValidator((data) => PayoutInput.parse(data))
  .handler(async ({ data }): Promise<PayoutResult> => {
    const key = process.env['PAYSTACK_SECRET_KEY'] || process.env['STRIPE_LIVE_API_KEY'];
    if (!key) {
      return { ok: false, error: 'Paystack secret key not configured.' };
    }

    // 1. Resolve bank name -> Paystack CBN bank_code
    const banksRes = await fetch('https://api.paystack.co/bank?country=nigeria', {
      headers: { Authorization: `Bearer ${key}` },
    });
    const banksJson = (await banksRes.json()) as {
      status?: boolean;
      data?: Array<{ name: string; code: string }>;
    };
    const needle = data.bankName.toLowerCase().trim();
    const matchedBank = (banksJson.data ?? []).find(
      (b) =>
        b.name.toLowerCase() === needle ||
        b.name.toLowerCase().includes(needle) ||
        needle.includes(b.name.toLowerCase()),
    );
    if (!matchedBank) {
      return {
        ok: false,
        error: `Could not match bank "${data.bankName}" on Paystack. Pay manually from /admin.`,
      };
    }

    // 2. Create Paystack Transfer Recipient
    const recRes = await fetch('https://api.paystack.co/transferrecipient', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'nuban',
        name: data.accountName,
        account_number: data.accountNumber,
        bank_code: matchedBank.code,
        currency: 'NGN',
      }),
    });
    const recJson = (await recRes.json()) as {
      status?: boolean;
      message?: string;
      data?: { recipient_code?: string };
    };
    if (!recRes.ok || !recJson.status || !recJson.data?.recipient_code) {
      return {
        ok: false,
        error: recJson.message || 'Could not create Paystack transfer recipient.',
      };
    }

    // 3. Initiate Transfer from Paystack balance
    const txRes = await fetch('https://api.paystack.co/transfer', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'balance',
        amount: data.amountNaira * 100,
        recipient: recJson.data.recipient_code,
        reason: `Campulse Market Payout (${data.orderId})`,
        reference: `payout_${data.orderId}_${Date.now()}`.slice(0, 50),
      }),
    });
    const txJson = (await txRes.json()) as {
      status?: boolean;
      message?: string;
      data?: { transfer_code?: string; status?: string };
    };
    if (!txRes.ok || !txJson.status || !txJson.data?.transfer_code) {
      return {
        ok: false,
        error:
          txJson.message ||
          'Automatic transfer could not complete (check Paystack balance / OTP settings). Pay from /admin.',
      };
    }

    return {
      ok: true,
      transferCode: txJson.data.transfer_code,
      status: txJson.data.status ?? 'pending',
    };
  });
