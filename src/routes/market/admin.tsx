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
  } = useMarket();
  const [paidOutIds, setPaidOutIds] = useState<Record<string, boolean>>({});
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

      {/* Payout Queue */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Landmark className="size-5 text-secondary" />
          <h2 className="text-lg font-extrabold">Settled Seller Payout Queue</h2>
        </div>

        {settledOrders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No settled orders awaiting payout yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {settledOrders.map((order) => {
              const shop = shops.find((s) => s.id === order.shopId);
              const sent = Boolean(paidOutIds[order.id]);
              return (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-xs"
                >
                  <div>
                    <p className="font-extrabold">
                      {order.id} · {formatNaira(order.total - order.runnerFee)}
                    </p>
                    <p className="text-muted-foreground">
                      Shop: {shop?.name ?? order.items[0]?.shopName ?? 'Vendor'} ·{' '}
                      {shop?.bankName && shop?.accountNumber
                        ? `${shop.bankName} — ${shop.accountNumber} (${shop.accountName})`
                        : 'No bank details saved yet'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPaidOutIds((prev) => ({ ...prev, [order.id]: !sent }));
                      toast.success(
                        sent ? 'Marked payout pending.' : `Marked payout sent for ${order.id}.`,
                      );
                    }}
                    className={`rounded-lg px-3 py-1.5 font-bold transition ${
                      sent
                        ? 'bg-secondary/15 text-secondary'
                        : 'bg-primary text-primary-foreground hover:opacity-90'
                    }`}
                  >
                    {sent ? 'Payout Sent ✓' : 'Mark Payout Sent'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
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
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold">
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
