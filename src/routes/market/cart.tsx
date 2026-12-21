import { useEffect, useState } from 'react';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  Bike,
  CreditCard,
  KeyRound,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useStudent } from '@/components/campus/AuthProvider';
import {
  SAFE_ZONES,
  calculateEscrowServiceFee,
  calculatePaystackBuyerFee,
  formatNaira,
} from '@/lib/market/data';
import { initializeMarketPayment } from '@/lib/market/paystack.functions';
import { sendMarketOrderEmail } from '@/lib/market/notifications.functions';
import { useMarket } from '@/lib/market/store';
import { PENDING_PAYSTACK_KEY, type PendingPaystackPayload } from './callback';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/cart')({
  head: () =>
    pageHead(
      'Cart & Escrow Checkout — Campulse Market',
      'Review your campus cart and pay safely with Paystack escrow protection and a 4-digit handover PIN.',
    ),
  component: CartPage,
});

function CartPage() {
  const navigate = useNavigate();
  const { user } = useStudent();
  const {
    cart,
    items,
    shops,
    globalPromos,
    activeGlobalPromo,
    walletBalance,
    topUpDemoWallet,
    updateCartQty,
    removeFromCart,
    checkoutEscrow,
  } = useMarket();

  const [meetupZone, setMeetupZone] = useState(SAFE_ZONES[0].name);
  const [deliveryMode, setDeliveryMode] = useState<'pickup' | 'runner'>('pickup');
  const [email, setEmail] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; pct: number } | null>(null);
  const [paystackBusy, setPaystackBusy] = useState(false);

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
  }, [user?.email, email]);

  const lines = cart
    .map((c) => {
      const item = items.find((i) => i.id === c.itemId);
      if (!item) return null;
      const shop = shops.find((s) => s.id === item.shopId);
      return { ...c, item, shop };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const baseSubtotal = lines.reduce((sum, l) => sum + l.item.price * l.quantity, 0);
  const markupPct = activeGlobalPromo?.discountPct ?? 0;
  const markupAmount = markupPct > 0 ? Math.round((baseSubtotal * markupPct) / 100) : 0;
  const subtotal = baseSubtotal + markupAmount;
  const discountAmount = appliedPromo
    ? appliedPromo.code === activeGlobalPromo?.code
      ? markupAmount
      : Math.round((subtotal * appliedPromo.pct) / 100)
    : 0;
  const runnerFee = deliveryMode === 'runner' && lines.length > 0 ? 500 : 0;
  const preFeeTotal = Math.max(0, subtotal - discountAmount + runnerFee);
  const paystackFee = calculatePaystackBuyerFee(preFeeTotal);
  const serviceFee = calculateEscrowServiceFee(preFeeTotal);
  const gatewayFee = paystackFee + serviceFee;
  const total = preFeeTotal + gatewayFee;

  function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const globalMatch = globalPromos.find((p) => p.active && p.code.toUpperCase() === code);
    if (globalMatch) {
      setAppliedPromo({ code: globalMatch.code, pct: globalMatch.discountPct });
      toast.success(`Applied ${globalMatch.discountPct}% discount (${globalMatch.code})!`);
      return;
    }
    const matchingShop = lines
      .map((l) => l.shop)
      .find((s) => s?.promoCode?.toUpperCase() === code && (s.promoDiscountPct ?? 0) > 0);
    if (matchingShop && matchingShop.promoDiscountPct) {
      setAppliedPromo({ code, pct: matchingShop.promoDiscountPct });
      toast.success(`Applied ${matchingShop.promoDiscountPct}% discount (${code})!`);
      return;
    }
    toast.error('Promo code not valid or paused.');
  }

  async function handlePaystackCheckout() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      toast.error('Enter your email address for Paystack receipt and escrow PIN.');
      return;
    }

    setPaystackBusy(true);
    try {
      const res = await initializeMarketPayment({
        data: {
          email: trimmedEmail,
          amountNaira: total,
          meetupZone,
          deliveryMode,
          origin: window.location.origin,
        },
      });

      if ('error' in res) {
        toast.error(res.error);
        return;
      }

      const pending: PendingPaystackPayload = {
        reference: res.reference,
        meetupZone,
        deliveryMode,
        runnerFee,
        gatewayFee,
        sellerPayout: baseSubtotal,
        total,
        buyerEmail: trimmedEmail,
        shopId: lines[0]?.item.shopId,
        items: lines.map((l) => ({
          itemId: l.item.id,
          title: l.item.title,
          shopName: l.shop?.name ?? 'Campus Vendor',
          price: l.item.price,
          quantity: l.quantity,
        })),
      };

      try {
        localStorage.setItem(PENDING_PAYSTACK_KEY, JSON.stringify(pending));
      } catch {
        // ignore storage errors
      }

      window.location.assign(res.url);
    } finally {
      setPaystackBusy(false);
    }
  }

  function handleDemoCheckout() {
    const res = checkoutEscrow({
      meetupZone,
      deliveryMode,
      discountPct: appliedPromo?.pct ?? 0,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const targetEmail = email.trim() || user?.email;
    if (targetEmail && targetEmail.includes('@')) {
      void sendMarketOrderEmail({
        data: {
          toEmail: targetEmail,
          orderId: res.order.id,
          totalNaira: res.order.total,
          meetupZone: res.order.meetupZone,
          pin: res.order.pin,
          itemsSummary: res.order.items.map((l) => `${l.quantity}× ${l.title}`).join(', '),
        },
      });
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
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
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
          <aside className="h-fit space-y-4 rounded-2xl border border-border bg-card p-5">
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

            <div className="space-y-1.5">
              <label htmlFor="checkout-email" className="text-xs font-bold text-muted-foreground">
                Receipt email (for Paystack)
              </label>
              <input
                id="checkout-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@student.oauife.edu.ng"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="promo-code" className="text-xs font-bold text-muted-foreground">
                Promo code (try CAMPULSE5)
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="CAMPULSE5"
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold hover:bg-muted"
                >
                  Apply
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-bold">{formatNaira(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Promo ({appliedPromo?.code})</span>
                  <span className="font-bold">-{formatNaira(discountAmount)}</span>
                </div>
              )}
              {runnerFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Runner delivery</span>
                  <span className="font-bold">{formatNaira(runnerFee)}</span>
                </div>
              )}
              {paystackFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paystack gateway fee</span>
                  <span className="font-bold">{formatNaira(paystackFee)}</span>
                </div>
              )}
              {serviceFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Escrow protection fee (2%)</span>
                  <span className="font-bold">{formatNaira(serviceFee)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold">
                <span>Total (Escrow)</span>
                <span>{formatNaira(total)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={paystackBusy}
              onClick={() => void handlePaystackCheckout()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary py-3 text-xs font-bold text-secondary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-60"
            >
              {paystackBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CreditCard className="size-4" />
              )}
              Pay {formatNaira(total)} with Paystack
            </button>

            <div className="space-y-2 rounded-xl bg-muted/60 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Wallet className="size-3.5 text-secondary" />
                  Demo wallet (test mode)
                </span>
                <span className="font-extrabold">{formatNaira(walletBalance)}</span>
              </div>
              <div className="flex gap-2">
                {walletBalance < total && (
                  <button
                    type="button"
                    onClick={() => {
                      topUpDemoWallet(25000);
                      toast.success('Added ₦25,000 to Demo wallet.');
                    }}
                    className="flex-1 rounded-lg border border-secondary/40 bg-secondary/10 py-1.5 text-[11px] font-bold text-secondary hover:bg-secondary/20"
                  >
                    + Top up ₦25,000
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDemoCheckout}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-card py-1.5 text-[11px] font-bold hover:bg-muted"
                >
                  <KeyRound className="size-3" />
                  Pay with Demo wallet
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
