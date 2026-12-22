import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  KeyRound,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { canApproveRoles } from '@/lib/campus/data';
import { formatNaira } from '@/lib/market/data';
import { triggerSellerPayout } from '@/lib/market/paystack.functions';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/admin')({
  head: () =>
    pageHead(
      'Market Admin — Payouts & Disputes | Campulse Market',
      'Review escrow volume, seller payout bank accounts, and resolve order disputes.',
    ),
  component: () => (
    <RequireMarketAuth>
      <MarketAdminPage />
    </RequireMarketAuth>
  ),
});

function MarketAdminPage() {
  const { user } = useStudent();
  const {
    shops,
    orders,
    runnerJobs,
    globalPromos,
    updateOrderStatus,
    upsertGlobalPromo,
    toggleGlobalPromo,
    deleteGlobalPromo,
    markOrdersPaidOut,
    toggleShopFeatured,
    toggleShopPro,
  } = useMarket();
  const [sendingShopId, setSendingShopId] = useState<string | null>(null);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPct, setNewPromoPct] = useState('10');

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ['my-roles', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id);
      return (data ?? []).map((r) => r.role);
    },
  });

  const isAdmin = canApproveRoles(roles);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Checking admin permissions…
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <ShieldAlert className="mx-auto size-10 text-destructive" />
        <h1 className="mt-3 text-xl font-extrabold">Admin access required</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Only My Campulse admins can access the Market Payout &amp; Dispute Desk.
        </p>
      </div>
    );
  }

  const totalVolume = orders.reduce((s, o) => s + o.total, 0);
  const settledOrders = orders.filter((o) => o.status === 'completed');
  const heldOrders = orders.filter((o) => o.status !== 'completed');
  const openJobs = runnerJobs.filter((j) => j.status === 'open').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <ShieldCheck className="size-4" />
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            Escrow Payouts &amp; Disputes
          </h1>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Escrow Volume', value: formatNaira(totalVolume), icon: Wallet },
          { label: 'Settled Orders', value: String(settledOrders.length), icon: CheckCircle2 },
          { label: 'Held in Escrow', value: String(heldOrders.length), icon: KeyRound },
          { label: 'Active Shops / Open Jobs', value: `${shops.length} / ${openJobs}`, icon: Store },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>{stat.label}</span>
              <stat.icon className="size-4 text-secondary" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Global Promo Codes (For Everyone) */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Tag className="size-5 text-secondary" />
          <div>
            <h2 className="text-lg font-extrabold">Global Markup &amp; Promo Codes</h2>
            <p className="text-xs text-muted-foreground">
              Adds % to all displayed prices; buyers who apply your code at checkout get that %
              removed (sellers always keep their base price).
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPromoCode.trim()) return;
            upsertGlobalPromo(newPromoCode, Number(newPromoPct) || 10);
            toast.success(`Global promo ${newPromoCode.trim().toUpperCase()} is now live!`);
            setNewPromoCode('');
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            required
            type="text"
            placeholder="e.g. OAU10 or VICENZA20"
            value={newPromoCode}
            onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
            className="w-44 rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold uppercase"
          />
          <input
            required
            type="number"
            min={1}
            max={50}
            value={newPromoPct}
            onChange={(e) => setNewPromoPct(e.target.value)}
            aria-label="Discount percent"
            className="w-20 rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold"
          />
          <span className="text-xs font-semibold text-muted-foreground">% off</span>
          <button
            type="submit"
            className="rounded-xl bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground hover:opacity-90"
          >
            Add Global Promo
          </button>
        </form>

        <div className="grid gap-2 sm:grid-cols-2">
          {globalPromos.map((promo) => (
            <div
              key={promo.code}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-extrabold">{promo.code}</span>
                <span className="ml-2 font-bold text-secondary">{promo.discountPct}% off</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleGlobalPromo(promo.code)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    promo.active
                      ? 'bg-secondary/15 text-secondary'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {promo.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteGlobalPromo(promo.code);
                    toast.success(`Removed ${promo.code}.`);
                  }}
                  aria-label={`Delete ${promo.code}`}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop Monetization: Featured Placement & Pro Tier */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Store className="size-5 text-secondary" />
          <div>
            <h2 className="text-lg font-extrabold">Featured Placement &amp; Pro Shop Tier</h2>
            <p className="text-xs text-muted-foreground">
              Pin paid Featured shops to the top of /market and toggle Pro/Verified status (waives
              1% instant cashout fee).
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {shops.map((shop) => (
            <div
              key={shop.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-3 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-extrabold">{shop.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{shop.locationNote}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    toggleShopFeatured(shop.id);
                    toast.success(
                      shop.isFeatured
                        ? `Removed Featured placement for ${shop.name}.`
                        : `${shop.name} is now Featured at the top of /market!`,
                    );
                  }}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    shop.isFeatured
                      ? 'bg-amber-500/20 text-amber-700'
                      : 'border border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {shop.isFeatured ? '⭐ Featured' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleShopPro(shop.id);
                    toast.success(
                      shop.isPro
                        ? `Switched ${shop.name} to Standard tier.`
                        : `Upgraded ${shop.name} to Pro / Verified!`,
                    );
                  }}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    shop.isPro
                      ? 'bg-secondary/20 text-secondary'
                      : 'border border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {shop.isPro ? 'Pro ✓' : 'Set Pro'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Payout Queue */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="size-5 text-secondary" />
            <div>
              <h2 className="text-lg font-extrabold">7:00 PM Seller Batch Payout Queue</h2>
              <p className="text-xs text-muted-foreground">
                Settled orders grouped per shop for a single 7:00 PM WAT Paystack transfer (saves
                per-order transfer fees).
              </p>
            </div>
          </div>
        </div>

        {(() => {
          const pendingBatch = settledOrders.filter(
            (o) => o.payoutStatus !== 'paid_instant' && o.payoutStatus !== 'paid_batch',
          );
          if (pendingBatch.length === 0) {
            return (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                No settled orders awaiting 7:00 PM batch payout.
              </p>
            );
          }

          const grouped = new Map<
            string,
            { shopId: string; shopName: string; amount: number; orderIds: string[] }
          >();
          for (const order of pendingBatch) {
            const key = order.shopId || 'unknown';
            const shop = shops.find((s) => s.id === order.shopId);
            const payout =
              order.sellerPayout ??
              Math.max(100, order.total - order.runnerFee - (order.gatewayFee ?? 0));
            const existing = grouped.get(key);
            if (existing) {
              existing.amount += payout;
              existing.orderIds.push(order.id);
            } else {
              grouped.set(key, {
                shopId: key,
                shopName: shop?.name ?? order.items[0]?.shopName ?? 'Vendor',
                amount: payout,
                orderIds: [order.id],
              });
            }
          }

          return (
            <div className="space-y-2.5">
              {Array.from(grouped.values()).map((group) => {
                const shop = shops.find((s) => s.id === group.shopId);
                const hasBank = Boolean(
                  shop?.bankName && shop?.accountNumber && shop?.accountName,
                );
                const isSending = sendingShopId === group.shopId;

                return (
                  <div
                    key={group.shopId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-extrabold">
                        {group.shopName} · {formatNaira(group.amount)} ({group.orderIds.length}{' '}
                        {group.orderIds.length === 1 ? 'order' : 'orders'})
                      </p>
                      <p className="text-muted-foreground">
                        {hasBank
                          ? `${shop!.bankName} — ${shop!.accountNumber} (${shop!.accountName})`
                          : 'No bank details saved yet'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!hasBank || isSending}
                        onClick={async () => {
                          if (!shop?.bankName || !shop?.accountNumber || !shop?.accountName) return;
                          setSendingShopId(group.shopId);
                          try {
                            const res = await triggerSellerPayout({
                              data: {
                                orderId: `batch7pm_${group.shopId}_${Date.now()}`,
                                amountNaira: group.amount,
                                bankName: shop.bankName,
                                accountNumber: shop.accountNumber,
                                accountName: shop.accountName,
                              },
                            });
                            if (!res.ok) {
                              toast.error(res.error);
                              return;
                            }
                            markOrdersPaidOut(group.orderIds, 'paid_batch');
                            toast.success(
                              `Sent ${formatNaira(group.amount)} 7 PM batch to ${group.shopName} (${res.transferCode}).`,
                            );
                          } finally {
                            setSendingShopId(null);
                          }
                        }}
                        className="rounded-lg bg-secondary px-3 py-1.5 font-bold text-secondary-foreground hover:opacity-90 disabled:opacity-50"
                      >
                        {isSending ? 'Sending…' : 'Send 7:00 PM Batch (Paystack)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          markOrdersPaidOut(group.orderIds, 'paid_batch');
                          toast.success(`Marked 7:00 PM batch sent for ${group.shopName}.`);
                        }}
                        className="rounded-lg bg-primary px-3 py-1.5 font-bold text-primary-foreground hover:opacity-90"
                      >
                        Mark Batch Sent
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </section>

      {/* All Orders & Dispute Override */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-extrabold">All Orders &amp; Dispute Controls</h2>
        {orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No orders recorded yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold">{order.id}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        order.status === 'disputed'
                          ? 'bg-destructive/15 text-destructive'
                          : 'bg-muted'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      PIN: {order.pin}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {order.items.map((l) => `${l.quantity}× ${l.title}`).join(', ')} ·{' '}
                    {formatNaira(order.total)} · {order.meetupZone}
                  </p>
                  {order.disputeReason && (
                    <p className="mt-1 font-semibold text-destructive">
                      Dispute: {order.disputeReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {order.status !== 'completed' ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateOrderStatus(order.id, 'completed');
                        toast.success(`Admin released escrow for ${order.id}.`);
                      }}
                      className="rounded-lg bg-secondary px-3 py-1.5 font-bold text-secondary-foreground"
                    >
                      Force Release
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        updateOrderStatus(order.id, 'escrow_held');
                        toast.info(`Returned ${order.id} to escrow hold.`);
                      }}
                      className="rounded-lg border border-border px-3 py-1.5 font-bold hover:bg-muted"
                    >
                      Re-open Hold
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
