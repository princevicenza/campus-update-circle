import { useState } from 'react';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Bike,
  KeyRound,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { SAFE_ZONES, formatNaira } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/cart')({
  head: () =>
    pageHead(
      'Cart & Escrow Checkout — Campulse Market',
      'Review your campus cart and pay safely with escrow protection and a 4-digit handover PIN.',
    ),
  component: CartPage,
});

function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    items,
    shops,
    walletBalance,
    topUpDemoWallet,
    updateCartQty,
    removeFromCart,
    checkoutEscrow,
  } = useMarket();

  const [meetupZone, setMeetupZone] = useState(SAFE_ZONES[0].name);
  const [deliveryMode, setDeliveryMode] = useState<'pickup' | 'runner'>('pickup');

  const lines = cart
    .map((c) => {
      const item = items.find((i) => i.id === c.itemId);
      if (!item) return null;
      const shop = shops.find((s) => s.id === item.shopId);
      return { ...c, item, shop };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = lines.reduce((sum, l) => sum + l.item.price * l.quantity, 0);
  const runnerFee = deliveryMode === 'runner' && lines.length > 0 ? 500 : 0;
  const total = subtotal + runnerFee;

  function handleCheckout() {
    const res = checkoutEscrow({ meetupZone, deliveryMode });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Escrow locked! Your 4-digit handover PIN is ${res.order.pin}.`);
    void navigate({ to: '/market/orders' });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Cart &amp; Escrow Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Funds are held safely in escrow and only released when you share your 4-digit PIN.
        </p>
      </div>

      {lines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <ShoppingCart className="mx-auto size-10 text-muted-foreground/60" />
          <p className="mt-3 text-base font-bold">Your cart is empty.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Browse campus shops, New Buka, or the Student Flea Market to add items.
          </p>
          <Link
            to="/market"
            className="mt-5 inline-flex items-center rounded-xl bg-secondary px-4 py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
          >
            Explore Campulse Market
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Cart Lines */}
          <div className="space-y-3">
            {lines.map(({ item, shop, quantity }) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-2xl">
                    {item.emoji}
                  </span>
                  <div>
                    <h2 className="text-sm font-bold">{item.title}</h2>
                    <p className="text-xs text-muted-foreground">{shop?.name}</p>
                    <p className="mt-0.5 text-xs font-extrabold text-secondary">
                      {formatNaira(item.price)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-xl border border-border bg-background">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 hover:bg-muted"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 hover:bg-muted"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label="Remove item"
                    className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Escrow Checkout Panel */}
          <aside className="space-y-4 rounded-2xl border border-border bg-card p-5 h-fit">
            <h2 className="text-lg font-extrabold">Escrow Summary</h2>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground">Handover method</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMode('pickup')}
                  className={`rounded-xl border p-2.5 text-left text-xs font-bold transition ${
                    deliveryMode === 'pickup'
                      ? 'border-secondary bg-secondary/10 text-secondary'
                      : 'border-border bg-background'
                  }`}
                >
                  <ShieldCheck className="mb-1 size-4" />
                  Safe Zone Pickup
                  <span className="block text-[10px] font-normal text-muted-foreground">Free</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMode('runner')}
                  className={`rounded-xl border p-2.5 text-left text-xs font-bold transition ${
                    deliveryMode === 'runner'
                      ? 'border-secondary bg-secondary/10 text-secondary'
                      : 'border-border bg-background'
                  }`}
                >
                  <Bike className="mb-1 size-4" />
                  Campus Runner
                  <span className="block text-[10px] font-normal text-muted-foreground">
                    +₦500
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="meetup-zone" className="text-xs font-bold text-muted-foreground">
                {deliveryMode === 'runner' ? 'Drop-off / Meetup Zone' : 'Safe Meetup Zone'}
              </label>
              <select
                id="meetup-zone"
                value={meetupZone}
                onChange={(e) => setMeetupZone(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-semibold"
              >
                {SAFE_ZONES.map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 border-t border-border pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-bold">{formatNaira(subtotal)}</span>
              </div>
              {runnerFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Runner delivery</span>
                  <span className="font-bold">{formatNaira(runnerFee)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold">
                <span>Total (Escrow)</span>
                <span>{formatNaira(total)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-muted/60 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Wallet className="size-3.5 text-secondary" />
                  Demo wallet
                </span>
                <span className="font-extrabold">{formatNaira(walletBalance)}</span>
              </div>
              {walletBalance < total && (
                <button
                  type="button"
                  onClick={() => {
                    topUpDemoWallet(25000);
                    toast.success('Added ₦25,000 to Demo wallet.');
                  }}
                  className="mt-2 w-full rounded-lg border border-secondary/40 bg-secondary/10 py-1.5 text-[11px] font-bold text-secondary hover:bg-secondary/20"
                >
                  + Top up ₦25,000 Demo funds
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3 text-xs font-bold text-secondary-foreground shadow-xs transition hover:opacity-90"
            >
              <KeyRound className="size-4" />
              Pay with Escrow &amp; Get 4-Digit PIN
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
