import { useEffect, useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, KeyRound, Loader2, XCircle } from 'lucide-react';
import { verifyMarketPayment } from '@/lib/market/paystack.functions';
import { sendMarketOrderEmail } from '@/lib/market/notifications.functions';
import { useMarket } from '@/lib/market/store';
import type { EscrowOrder } from '@/lib/market/data';
import { pageHead } from '@/lib/campus/queries';

export const PENDING_PAYSTACK_KEY = 'campulse_market_pending_paystack_v1';

export interface PendingPaystackPayload {
  reference: string;
  meetupZone: string;
  deliveryMode: 'pickup' | 'runner';
  items: EscrowOrder['items'];
  total: number;
  runnerFee: number;
  gatewayFee?: number;
  sellerPayout?: number;
  shopId?: string;
  buyerEmail?: string;
}

export const Route = createFileRoute('/market/callback')({
  head: () =>
    pageHead(
      'Confirming your payment — Campulse Market',
      'Verifying your Paystack escrow payment for Campulse Market.',
    ),
  validateSearch: (search: Record<string, unknown>) => ({
    reference:
      typeof search['reference'] === 'string'
        ? search['reference']
        : typeof search['trxref'] === 'string'
          ? search['trxref']
          : '',
  }),
  component: MarketPaystackCallback,
});

function MarketPaystackCallback() {
  const { reference } = Route.useSearch();
  const { recordVerifiedPaystackOrder } = useMarket();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Confirming your Paystack payment…');
  const [createdOrder, setCreatedOrder] = useState<EscrowOrder | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!reference) {
        setStatus('error');
        setMessage('Missing Paystack payment reference.');
        return;
      }

      let pending: PendingPaystackPayload | null = null;
      try {
        const raw = localStorage.getItem(PENDING_PAYSTACK_KEY);
        if (raw) pending = JSON.parse(raw) as PendingPaystackPayload;
      } catch {
        // ignore storage read error
      }

      const result = await verifyMarketPayment({
        data: {
          reference,
          expectedAmountNaira: pending?.total,
        },
      });

      if (cancelled) return;

      if (!result.ok) {
        setStatus('error');
        setMessage(result.error);
        return;
      }

      const order = recordVerifiedPaystackOrder({
        reference: result.reference,
        meetupZone: pending?.meetupZone ?? 'SUB Front Steps',
        deliveryMode: pending?.deliveryMode ?? 'pickup',
        items: pending?.items ?? [
          {
            itemId: 'paystack-order',
            title: 'Campulse Market Order',
            shopName: 'Campus Vendor',
            price: result.amountNaira,
            quantity: 1,
          },
        ],
        total: pending?.total ?? result.amountNaira,
        runnerFee: pending?.runnerFee ?? 0,
        gatewayFee: pending?.gatewayFee,
        sellerPayout: pending?.sellerPayout,
        shopId: pending?.shopId,
        buyerEmail: pending?.buyerEmail,
      });

      try {
        localStorage.removeItem(PENDING_PAYSTACK_KEY);
      } catch {
        // ignore
      }

      if (pending?.buyerEmail) {
        void sendMarketOrderEmail({
          data: {
            toEmail: pending.buyerEmail,
            orderId: order.id,
            totalNaira: order.total,
            meetupZone: order.meetupZone,
            pin: order.pin,
            itemsSummary: order.items.map((l) => `${l.quantity}× ${l.title}`).join(', '),
          },
        });
      }

      setCreatedOrder(order);
      setStatus('success');
      setMessage('Payment verified and locked in escrow!');
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [reference, recordVerifiedPaystackOrder]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-xs">
      {status === 'verifying' && (
        <>
          <Loader2 className="mx-auto size-10 animate-spin text-secondary" />
          <h1 className="mt-4 text-xl font-extrabold">Confirming payment</h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        </>
      )}

      {status === 'success' && (
        <>
          <CheckCircle2 className="mx-auto size-12 text-secondary" />
          <h1 className="mt-4 text-xl font-extrabold">{message}</h1>
          {createdOrder && (
            <div className="mt-4 rounded-xl bg-primary p-4 text-primary-foreground">
              <p className="text-xs font-semibold opacity-80">Your 4-digit handover PIN</p>
              <p className="mt-1 inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-widest text-accent">
                <KeyRound className="size-5" />
                {createdOrder.pin}
              </p>
              <p className="mt-1 text-[11px] opacity-80">
                Inspect your item first before sharing this PIN.
              </p>
            </div>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/market/orders"
              className="rounded-xl bg-secondary px-5 py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
            >
              View Orders
            </Link>
            <Link
              to="/market"
              className="rounded-xl border border-border px-5 py-2.5 text-xs font-bold hover:bg-muted"
            >
              Back to Market
            </Link>
          </div>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="mx-auto size-12 text-destructive" />
          <h1 className="mt-4 text-xl font-extrabold">Could not confirm payment</h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          {reference && (
            <p className="mt-2 text-xs font-mono text-muted-foreground">Reference: {reference}</p>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/market/cart"
              className="rounded-xl bg-secondary px-5 py-2.5 text-xs font-bold text-secondary-foreground"
            >
              Return to Cart
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
