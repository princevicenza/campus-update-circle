import { useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, KeyRound, MessageSquare, PackageCheck, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { RunnerLiveTrace } from '@/components/market/RunnerLiveTrace';
import { formatNaira } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/orders')({
  head: () =>
    pageHead(
      'Orders & Escrow PIN — Campulse Market',
      'Track your escrow-protected orders and confirm delivery with your 4-digit handover PIN.',
    ),
  component: () => (
    <RequireMarketAuth>
      <OrdersPage />
    </RequireMarketAuth>
  ),
});

function OrdersPage() {
  const { orders, shops, runnerJobs, verifyOrderPin } = useMarket();
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});

  function handleConfirm(orderId: string) {
    const ok = verifyOrderPin(orderId, pinInputs[orderId] ?? '');
    if (!ok) {
      toast.error('Incorrect 4-digit handover PIN.');
      return;
    }
    toast.success('PIN verified! Escrow funds released to the seller.');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Orders &amp; Escrow PINs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Inspect your item at the Safe Meetup Zone before entering or sharing your 4-digit PIN.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <PackageCheck className="mx-auto size-10 text-muted-foreground/60" />
          <p className="mt-3 text-base font-bold">No orders yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Orders placed via Escrow Checkout will appear here with their 4-digit handover PIN.
          </p>
          <Link
            to="/market"
            className="mt-5 inline-flex items-center rounded-xl bg-secondary px-4 py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
          >
            Browse shops
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const done = order.status === 'completed';
            const runnerJob = runnerJobs.find((j) => j.orderId === order.id);
            const shop = shops.find((s) => s.id === order.shopId);
            return (
              <article
                key={order.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-extrabold">{order.id}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          done
                            ? 'bg-secondary/15 text-secondary'
                            : 'bg-accent/35 text-accent-foreground'
                        }`}
                      >
                        {done ? 'Escrow Released ✓' : 'Escrow Held'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Meetup: {order.meetupZone} ·{' '}
                      {order.deliveryMode === 'runner' ? 'Campus Runner' : 'Self Pickup'}
                    </p>
                    {shop?.ownerId && (
                      <Link
                        to="/messages"
                        search={{ to: shop.ownerId }}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:underline"
                      >
                        <MessageSquare className="size-3" />
                        Message Seller
                      </Link>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="font-display text-base font-extrabold">
                      {formatNaira(order.total)}
                    </p>
                    {!done && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                        <KeyRound className="size-3.5 text-accent" />
                        Handover PIN: <span className="tracking-widest text-accent">{order.pin}</span>
                      </p>
                    )}
                  </div>
                </div>

                <ul className="mt-3 space-y-1 text-xs">
                  {order.items.map((line) => (
                    <li key={line.itemId} className="flex justify-between">
                      <span>
                        {line.quantity}× {line.title}{' '}
                        <span className="text-muted-foreground">({line.shopName})</span>
                      </span>
                      <span className="font-semibold">
                        {formatNaira(line.price * line.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {runnerJob && !done && <RunnerLiveTrace job={runnerJob} />}

                {done ? (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                    <CheckCircle2 className="size-4" />
                    Handover confirmed and escrow settled.
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <ShieldCheck className="size-4 text-secondary" />
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="Enter 4-digit PIN to release"
                      value={pinInputs[order.id] ?? ''}
                      onChange={(e) =>
                        setPinInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="w-52 rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-bold tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirm(order.id)}
                      className="rounded-xl bg-secondary px-3.5 py-1.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
                    >
                      Verify &amp; Release
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
