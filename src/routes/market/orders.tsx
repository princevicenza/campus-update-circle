import { useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  Star,
} from 'lucide-react';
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
  const { orders, shops, runnerJobs, verifyOrderPin, submitOrderReview, reportOrderDispute } =
    useMarket();
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [ratingInputs, setRatingInputs] = useState<Record<string, number>>({});
  const [reviewInputs, setReviewInputs] = useState<Record<string, string>>({});
  const [disputeInputs, setDisputeInputs] = useState<Record<string, string>>({});
  const [openDisputeId, setOpenDisputeId] = useState<string | null>(null);

  function handleConfirm(orderId: string) {
    const ok = verifyOrderPin(orderId, pinInputs[orderId] ?? '');
    if (!ok) {
      toast.error('Incorrect 4-digit handover PIN.');
      return;
    }
    toast.success(
      'PIN verified! Escrow released — added to 7:00 PM batch payout (or withdraw anytime in Shop Desk).',
    );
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
                            : order.status === 'disputed'
                              ? 'bg-destructive/15 text-destructive'
                              : 'bg-accent/35 text-accent-foreground'
                        }`}
                      >
                        {done
                          ? 'Escrow Released ✓'
                          : order.status === 'disputed'
                            ? 'Dispute Open'
                            : 'Escrow Held'}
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
                  <div className="mt-4 space-y-3 border-t border-border pt-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                      <CheckCircle2 className="size-4" />
                      Handover confirmed and escrow settled.
                    </p>

                    {order.rating ? (
                      <div className="rounded-xl bg-muted/50 p-3 text-xs">
                        <p className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="size-3.5 fill-current" />
                          Your rating: {order.rating}/5
                        </p>
                        {order.reviewText && (
                          <p className="mt-1 text-muted-foreground">&ldquo;{order.reviewText}&rdquo;</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
                        <p className="text-xs font-bold">Rate this order</p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => {
                            const selected = (ratingInputs[order.id] ?? 5) >= n;
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() =>
                                  setRatingInputs((prev) => ({ ...prev, [order.id]: n }))
                                }
                                aria-label={`Rate ${n} stars`}
                                className="p-0.5"
                              >
                                <Star
                                  className={`size-5 ${
                                    selected
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-muted-foreground'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            placeholder="Optional short review..."
                            value={reviewInputs[order.id] ?? ''}
                            onChange={(e) =>
                              setReviewInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="flex-1 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              submitOrderReview(
                                order.id,
                                ratingInputs[order.id] ?? 5,
                                reviewInputs[order.id],
                              );
                              toast.success('Thanks for your review!');
                            }}
                            className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground"
                          >
                            Submit Review
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-2">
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
                        onClick={() => void handleConfirm(order.id)}
                        className="rounded-xl bg-secondary px-3.5 py-1.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
                      >
                        Verify &amp; Release
                      </button>
                      {order.status !== 'disputed' && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenDisputeId((prev) => (prev === order.id ? null : order.id))
                          }
                          className="ml-auto inline-flex items-center gap-1 rounded-xl border border-destructive/30 px-3 py-1.5 text-xs font-bold text-destructive hover:bg-destructive/10"
                        >
                          <AlertTriangle className="size-3.5" />
                          Report Issue
                        </button>
                      )}
                    </div>

                    {order.status === 'disputed' && (
                      <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                        Dispute flagged: {order.disputeReason ?? 'Under admin review.'} Funds
                        remain frozen in escrow.
                      </p>
                    )}

                    {openDisputeId === order.id && order.status !== 'disputed' && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-2.5">
                        <input
                          type="text"
                          placeholder="Describe the issue (e.g. seller didn't show up, wrong item)"
                          value={disputeInputs[order.id] ?? ''}
                          onChange={(e) =>
                            setDisputeInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          className="min-w-56 flex-1 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            reportOrderDispute(order.id, disputeInputs[order.id] ?? '');
                            setOpenDisputeId(null);
                            toast.info('Dispute opened — funds frozen until admin review.');
                          }}
                          className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-bold text-destructive-foreground"
                        >
                          Freeze &amp; Report
                        </button>
                      </div>
                    )}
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
