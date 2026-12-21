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
  const { shops, orders, runnerJobs, updateOrderStatus } = useMarket();
  const [paidOutIds, setPaidOutIds] = useState<Record<string, boolean>>({});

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
