import { useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Landmark,
  PackageCheck,
  Plus,
  Power,
  ShieldCheck,
  Store,
  Trash2,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { MarketImagePicker } from '@/components/market/MarketImagePicker';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { RunnerLiveTrace } from '@/components/market/RunnerLiveTrace';
import { triggerSellerPayout } from '@/lib/market/paystack.functions';
import { useStudent } from '@/components/campus/AuthProvider';
import {
  CAMPUS_LANDMARKS,
  MARKET_ZONES,
  NEW_MARKET_ZONES,
  calculateInstantWithdrawFee,
  calculateTransferFee,
  formatNaira,
  type MarketZoneId,
} from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/vendor')({
  validateSearch: (search: Record<string, unknown>) => ({
    block: typeof search.block === 'string' ? search.block : undefined,
    room:
      typeof search.room === 'number' || typeof search.room === 'string'
        ? Number(search.room)
        : undefined,
    zone:
      typeof search.zone === 'string' &&
      ['new-buka', 'new-market', 'outposts', 'flea'].includes(search.zone)
        ? (search.zone as MarketZoneId)
        : undefined,
    nmZone: typeof search.nmZone === 'string' ? search.nmZone : undefined,
    nmBlock: typeof search.nmBlock === 'string' ? search.nmBlock : undefined,
  }),
  head: () =>
    pageHead(
      'Shop Desk - Campulse Market',
      'Claim your New Buka room or campus shop, add products, manage payouts, and verify handover PINs.',
    ),
  component: () => (
    <RequireMarketAuth>
      <VendorDeskPage />
    </RequireMarketAuth>
  ),
});

function resolveBukaSpotId(block?: string, room?: number): string | undefined {
  if (!block) return undefined;
  if (block === 'BigBar') return 'big-bar-spot';
  if (block === 'CarWash') return 'car-wash-spot';
  if (block === 'A' && room) return `block-a-${room}`;
  if (block === 'B' && room) return `block-b-${room}`;
  if (block === 'C' && room) return `block-c-${room}`;
  return undefined;
}

function formatSpotNote(block?: string, room?: number): string {
  if (!block) return '';
  if (block === 'BigBar') return 'New Buka · Big Bar (between Block A & B, extreme end)';
  if (block === 'CarWash') return 'New Buka · Car Wash (Block C, extreme end)';
  return `New Buka · Block ${block}${room ? `, Room ${room}` : ''}`;
}

function VendorDeskPage() {
  const { user } = useStudent();
  const { block, room, zone: searchZone, nmZone, nmBlock } = Route.useSearch();
  const {
    shops,
    items,
    orders,
    runnerJobs,
    registerShop,
    updateShopPayout,
    updateShopPromo,
    toggleShopOpen,
    addMarketItem,
    updateMarketItem,
    deleteMarketItem,
    markOrderReady,
    verifyOrderPin,
    markOrdersPaidOut,
  } = useMarket();
  const [withdrawing, setWithdrawing] = useState(false);

  const initialSpotId = resolveBukaSpotId(block, room);
  const initialNote =
    formatSpotNote(block, room) ||
    (searchZone === 'new-market' && nmZone
      ? `New Market · ${nmZone}${nmBlock ? `, Block ${nmBlock}` : ''}`
      : '');
  const initialZone: MarketZoneId = initialSpotId ? 'new-buka' : (searchZone ?? 'new-market');
  const initialLandmark =
    initialZone === 'new-buka'
      ? 'New Buka'
      : initialZone === 'outposts'
        ? 'SUB (Students Union Building)'
        : initialZone === 'flea'
          ? 'Hezekiah Oluwasanmi Library'
          : 'New Market';

  const [shopName, setShopName] = useState('');
  const [zone, setZone] = useState<MarketZoneId>(initialZone);
  const [landmark, setLandmark] = useState(initialLandmark);
  const [locationNote, setLocationNote] = useState(initialNote);
  const [nmZoneInput, setNmZoneInput] = useState(nmZone ?? 'Zone A');
  const [nmBlockInput, setNmBlockInput] = useState(nmBlock ?? '1');
  const [nmShopInput, setNmShopInput] = useState('');
  const [category, setCategory] = useState('Food & Canteen');
  const [ownerName, setOwnerName] = useState('');
  const [shopImageUrl, setShopImageUrl] = useState<string | undefined>(undefined);

  // Add item form
  const [selectedShopId, setSelectedShopId] = useState(shops[0]?.id ?? '');
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemEmoji, setItemEmoji] = useState('🛍️');
  const [itemImageUrl, setItemImageUrl] = useState<string | undefined>(undefined);

  // Payout details form
  const activeShop = shops.find((s) => s.id === selectedShopId) ?? shops[0];
  const [bankName, setBankName] = useState(activeShop?.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState(activeShop?.accountNumber ?? '');
  const [accountName, setAccountName] = useState(activeShop?.accountName ?? '');

  // Seller PIN verification inputs
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [promoCodeInput, setPromoCodeInput] = useState(activeShop?.promoCode ?? '');
  const [promoPctInput, setPromoPctInput] = useState(String(activeShop?.promoDiscountPct ?? 10));

  function handleSelectShop(id: string) {
    setSelectedShopId(id);
    const next = shops.find((s) => s.id === id);
    setBankName(next?.bankName ?? '');
    setAccountNumber(next?.accountNumber ?? '');
    setAccountName(next?.accountName ?? '');
  }

  function handleClaimShop(e: React.FormEvent) {
    e.preventDefault();
    if (!shopName.trim()) return;
    const created = registerShop({
      name: shopName.trim(),
      zone,
      landmark,
      locationNote: locationNote.trim() || `${landmark} · Verified Spot`,
      bukaSpotId: initialSpotId,
      category,
      ownerName: ownerName.trim() || 'Student Vendor',
      imageUrl: shopImageUrl,
    });
    handleSelectShop(created.id);
    setShopName('');
    setShopImageUrl(undefined);
    toast.success(`${created.name} is now live on Campulse Market!`);
  }

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(itemPrice);
    const targetShop = activeShop;
    if (!targetShop || !itemTitle.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error('Select a shop and enter a valid item title and price.');
      return;
    }

    addMarketItem({
      shopId: targetShop.id,
      title: itemTitle.trim(),
      description: itemDesc.trim() || `Available at ${targetShop.locationNote}.`,
      price: numericPrice,
      category: targetShop.category,
      zone: targetShop.zone,
      landmark: targetShop.landmark,
      condition: targetShop.zone === 'new-buka' ? 'Fresh' : 'New',
      inStock: true,
      emoji: itemEmoji,
      imageUrl: itemImageUrl,
      tags: [itemTitle.trim().toLowerCase(), targetShop.landmark.toLowerCase()],
    });

    setItemTitle('');
    setItemPrice('');
    setItemDesc('');
    setItemImageUrl(undefined);
    toast.success(`Added ${itemTitle.trim()} to ${targetShop.name}.`);
  }

  function handleSavePayout(e: React.FormEvent) {
    e.preventDefault();
    if (!activeShop) return;
    if (!bankName.trim() || accountNumber.trim().length < 10 || !accountName.trim()) {
      toast.error('Enter your bank name, 10-digit account number, and account name.');
      return;
    }
    updateShopPayout(activeShop.id, {
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim(),
    });
    toast.success(`Saved payout bank details for ${activeShop.name}.`);
  }

  function handleVerifyPin(orderId: string) {
    const ok = verifyOrderPin(orderId, pinInputs[orderId] ?? '');
    if (!ok) {
      toast.error('Incorrect 4-digit handover PIN.');
      return;
    }
    toast.success(
      'PIN verified! Amount added to your 7:00 PM payout balance (or withdraw immediately below).',
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">Vendor Portal</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Shop Desk</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Claim a New Buka room or campus shop, add products with photos, set payout bank details,
            and verify handover PINs.
          </p>
        </div>
        {!user && (
          <Link
            to="/market/join"
            className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground"
          >
            <ShieldCheck className="size-4" />
            Sign in for verified badge
          </Link>
        )}
      </div>

      {initialNote && (
        <div className="flex items-center gap-2 rounded-2xl border border-secondary/40 bg-secondary/10 px-4 py-3 text-xs font-bold text-secondary">
          <CheckCircle2 className="size-4" />
          Claiming spot: {initialNote}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Claim / Register Shop */}
        <form
          onSubmit={handleClaimShop}
          className="space-y-4 rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center gap-2">
            <Store className="size-5 text-secondary" />
            <h2 className="text-lg font-extrabold">
              {initialSpotId ? 'Claim New Buka Spot' : 'Register a Campus Shop'}
            </h2>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Shop name</label>
            <input
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Mama Put Special / Campus Tech Hub"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-bold">Zone</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as MarketZoneId)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                {MARKET_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Landmark</label>
              <select
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                {CAMPUS_LANDMARKS.map((lm) => (
                  <option key={lm.id} value={lm.name}>
                    {lm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-bold">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Food & Canteen, Gadgets..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Owner / Brand contact</label>
              <input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          {zone === 'new-market' && (
            <div className="grid gap-3 rounded-xl border border-secondary/30 bg-secondary/5 p-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-bold">New Market Zone</label>
                <select
                  value={nmZoneInput}
                  onChange={(e) => {
                    const nextZone = e.target.value;
                    setNmZoneInput(nextZone);
                    setLocationNote(
                      `New Market · ${nextZone}, Block ${nmBlockInput}${nmShopInput.trim() ? `, Shop ${nmShopInput.trim()}` : ''}`,
                    );
                  }}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                >
                  {NEW_MARKET_ZONES.map((z) => (
                    <option key={z.id} value={z.zoneLabel}>
                      {z.zoneLabel} ({z.knownFor})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">Block No.</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={nmBlockInput}
                  onChange={(e) => {
                    const nextBlock = e.target.value;
                    setNmBlockInput(nextBlock);
                    setLocationNote(
                      `New Market · ${nmZoneInput}, Block ${nextBlock}${nmShopInput.trim() ? `, Shop ${nmShopInput.trim()}` : ''}`,
                    );
                  }}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">Shop / Stall No.</label>
                <input
                  required
                  value={nmShopInput}
                  onChange={(e) => {
                    const nextShop = e.target.value;
                    setNmShopInput(nextShop);
                    setLocationNote(
                      `New Market · ${nmZoneInput}, Block ${nmBlockInput}${nextShop.trim() ? `, Stall ${nextShop.trim()}` : ''}`,
                    );
                  }}
                  placeholder="e.g. 4 (multiple stalls per block)"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold">Exact line / room note</label>
            <input
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
              placeholder="e.g. New Market · Line 2, Shop 8"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <MarketImagePicker
            label="Shopfront / spot photo"
            value={shopImageUrl}
            onChange={setShopImageUrl}
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
          >
            {initialSpotId ? 'Claim Spot & Open Shop' : 'Create Shop'}
          </button>
        </form>

        {/* Add Item */}
        <form
          onSubmit={handleAddItem}
          className="space-y-4 rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center gap-2">
            <Plus className="size-5 text-secondary" />
            <h2 className="text-lg font-extrabold">Add Item to Shop</h2>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Select shop</label>
            <select
              value={selectedShopId}
              onChange={(e) => handleSelectShop(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.locationNote})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
            <div className="space-y-1">
              <label className="text-xs font-bold">Item title</label>
              <input
                required
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="e.g. Special Fried Rice + Turkey"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Price (₦)</label>
              <input
                required
                type="number"
                min={100}
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                placeholder="3000"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[100px_1fr]">
            <div className="space-y-1">
              <label className="text-xs font-bold">Fallback icon</label>
              <select
                value={itemEmoji}
                onChange={(e) => setItemEmoji(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="🍲">🍲 Food</option>
                <option value="🔋">🔋 Tech</option>
                <option value="📸">📸 Studio</option>
                <option value="🚗">🚗 Auto</option>
                <option value="📘">📘 Book</option>
                <option value="🛍️">🛍️ Retail</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Short description</label>
              <input
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Freshly prepared, pickup or runner delivery..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <MarketImagePicker
            label="Product photo"
            value={itemImageUrl}
            onChange={setItemImageUrl}
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-secondary py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
          >
            Publish Item
          </button>

          <p className="text-[11px] text-muted-foreground">
            Currently listing {items.length} active items across {shops.length} campus shops.
          </p>
        </form>
      </div>

      {/* Seller Payout Details & Incoming Order PIN Desk */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSavePayout}
          className="space-y-4 rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center gap-2">
            <Landmark className="size-5 text-secondary" />
            <div>
              <h2 className="text-lg font-extrabold">Seller Payout Details</h2>
              <p className="text-xs text-muted-foreground">
                Where escrow funds are settled for {activeShop?.name ?? 'your shop'}.
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Bank name</label>
            <input
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. GTBank, OPay, Access Bank, Kuda"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-bold">Account number</label>
              <input
                required
                maxLength={10}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="0123456789"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">Account name</label>
              <input
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Account holder name"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
          >
            Save Payout Account
          </button>
        </form>

        {/* 7:00 PM Batch Balance & Instant Withdrawal */}
        {(() => {
          const pendingOrders = orders.filter(
            (o) =>
              o.status === 'completed' &&
              o.payoutStatus !== 'paid_instant' &&
              o.payoutStatus !== 'paid_batch' &&
              (!activeShop || !o.shopId || o.shopId === activeShop.id),
          );
          const pendingAmount = pendingOrders.reduce(
            (s, o) =>
              s + (o.sellerPayout ?? Math.max(100, o.total - o.runnerFee - (o.gatewayFee ?? 0))),
            0,
          );
          const transferFee = calculateTransferFee(pendingAmount);
          const instantFee = calculateInstantWithdrawFee(pendingAmount, activeShop?.isPro);
          const totalInstantFee = transferFee + instantFee;
          const instantNet = Math.max(0, pendingAmount - totalInstantFee);
          const hasBank = Boolean(
            activeShop?.bankName && activeShop?.accountNumber && activeShop?.accountName,
          );

          async function handleInstantWithdraw() {
            if (!activeShop || !hasBank || pendingAmount <= 0 || instantNet <= 0) return;
            setWithdrawing(true);
            try {
              const res = await triggerSellerPayout({
                data: {
                  orderId: `instant_${Date.now()}`,
                  amountNaira: instantNet,
                  bankName: activeShop.bankName!,
                  accountNumber: activeShop.accountNumber!,
                  accountName: activeShop.accountName!,
                },
              });
              if (!res.ok) {
                toast.error(res.error);
                return;
              }
              markOrdersPaidOut(
                pendingOrders.map((o) => o.id),
                'paid_instant',
              );
              toast.success(
                `Instant withdrawal sent (${formatNaira(instantNet)} after ${formatNaira(totalInstantFee)} fee, ref: ${res.transferCode}).`,
              );
            } finally {
              setWithdrawing(false);
            }
          }

          return (
            <section className="space-y-3 rounded-2xl border border-secondary/30 bg-secondary/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="size-5 text-secondary" />
                  <div>
                    <h2 className="text-base font-extrabold">
                      Payout Balance · 7:00 PM Batch
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Settled orders accumulate and pay out together at 7:00 PM WAT with zero
                      transfer fee to you.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Accumulated ({pendingOrders.length}{' '}
                    {pendingOrders.length === 1 ? 'order' : 'orders'})
                  </p>
                  <p className="text-xl font-extrabold text-secondary">
                    {formatNaira(pendingAmount)}
                  </p>
                </div>
              </div>

              {pendingAmount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-xs">
                  <div>
                    <p className="font-bold">Need your money right now?</p>
                    <p className="text-muted-foreground">
                      Instant Paystack transfer deducts {formatNaira(transferFee)} bank fee
                      {instantFee > 0
                        ? ` + ${formatNaira(instantFee)} instant fee`
                        : ' (Pro shop: ₦0 instant fee)'}{' '}
                      - you receive{' '}
                      <span className="font-extrabold text-foreground">
                        {formatNaira(instantNet)}
                      </span>{' '}
                      immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={withdrawing || !hasBank || instantNet <= 0}
                    onClick={handleInstantWithdraw}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Zap className="size-3.5" />
                    {withdrawing
                      ? 'Sending…'
                      : `Withdraw Immediately (${formatNaira(instantNet)})`}
                  </button>
                </div>
              )}
              {!hasBank && pendingAmount > 0 && (
                <p className="text-[11px] font-semibold text-amber-600">
                  Save your payout bank details above to enable 7:00 PM batch or instant withdrawals.
                </p>
              )}
            </section>
          );
        })()}

        <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <PackageCheck className="size-5 text-secondary" />
            <div>
              <h2 className="text-lg font-extrabold">Incoming Orders &amp; PIN Release</h2>
              <p className="text-xs text-muted-foreground">
                Mark orders ready and enter the buyer&apos;s 4-digit PIN at handover.
              </p>
            </div>
          </div>

          {orders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              No incoming orders yet.
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const completed = order.status === 'completed';
                const runnerJob = runnerJobs.find((j) => j.orderId === order.id);
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-border bg-background p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold">{order.id}</span>
                      <span className="font-extrabold text-secondary">
                        {formatNaira(order.total)}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {order.items.map((l) => `${l.quantity}× ${l.title}`).join(', ')} ·{' '}
                      {order.meetupZone}
                    </p>

                    {runnerJob && !completed && <RunnerLiveTrace job={runnerJob} />}

                    {completed ? (
                      <p className="mt-2 inline-flex items-center gap-1 font-bold text-secondary">
                        <CheckCircle2 className="size-3.5" />
                        Settled
                      </p>
                    ) : (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {order.status === 'escrow_held' && (
                          <button
                            type="button"
                            onClick={() => {
                              markOrderReady(order.id);
                              toast.success(`Order ${order.id} marked ready for pickup.`);
                            }}
                            className="rounded-lg border border-secondary/40 bg-secondary/10 px-2.5 py-1 font-bold text-secondary hover:bg-secondary/20"
                          >
                            Mark Ready
                          </button>
                        )}
                        <div className="flex items-center gap-1.5">
                          <KeyRound className="size-3.5 text-muted-foreground" />
                          <input
                            type="text"
                            maxLength={4}
                            placeholder="Buyer PIN"
                            value={pinInputs[order.id] ?? ''}
                            onChange={(e) =>
                              setPinInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="w-24 rounded-lg border border-input bg-card px-2 py-1 text-xs font-bold tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => void handleVerifyPin(order.id)}
                            className="rounded-lg bg-secondary px-2.5 py-1 font-bold text-secondary-foreground"
                          >
                            Release
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Manage Shop Open/Closed & Inventory */}
      {activeShop && (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <h2 className="text-lg font-extrabold">
                Manage Shop &amp; Inventory ({activeShop.name})
              </h2>
              <p className="text-xs text-muted-foreground">
                Toggle your shop open/closed for the day, update prices, or mark items sold out.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                toggleShopOpen(activeShop.id);
                toast.success(
                  activeShop.isOpen
                    ? `${activeShop.name} marked Closed.`
                    : `${activeShop.name} marked Open!`,
                );
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeShop.isOpen
                  ? 'bg-secondary/15 text-secondary hover:bg-secondary/25'
                  : 'bg-destructive/15 text-destructive hover:bg-destructive/25'
              }`}
            >
              <Power className="size-3.5" />
              {activeShop.isOpen ? 'Shop Open (tap to close)' : 'Shop Closed (tap to open)'}
            </button>
          </div>

          {/* Vendor Promo Code */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-3 text-xs">
            <span className="font-bold">Promo Code:</span>
            <input
              type="text"
              placeholder="e.g. OAU10"
              value={promoCodeInput}
              onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
              className="w-28 rounded-lg border border-input bg-card px-2.5 py-1.5 font-bold uppercase"
            />
            <input
              type="number"
              min={1}
              max={50}
              value={promoPctInput}
              onChange={(e) => setPromoPctInput(e.target.value)}
              aria-label="Discount percent"
              className="w-16 rounded-lg border border-input bg-card px-2 py-1.5 font-bold"
            />
            <span className="text-muted-foreground">% off</span>
            <button
              type="button"
              onClick={() => {
                updateShopPromo(activeShop.id, promoCodeInput, Number(promoPctInput) || 10);
                toast.success(
                  promoCodeInput.trim()
                    ? `Promo code ${promoCodeInput.trim().toUpperCase()} active!`
                    : 'Promo code cleared.',
                );
              }}
              className="rounded-lg bg-primary px-3 py-1.5 font-bold text-primary-foreground"
            >
              Save Promo
            </button>
          </div>

          {items.filter((i) => i.shopId === activeShop.id).length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              No items in this shop yet. Add your first item above.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {items
                .filter((i) => i.shopId === activeShop.id)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="size-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-lg">
                          {item.emoji}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-bold">{item.title}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <input
                            type="number"
                            min={100}
                            defaultValue={item.price}
                            onBlur={(e) => {
                              const next = Number(e.target.value);
                              if (Number.isFinite(next) && next > 0 && next !== item.price) {
                                updateMarketItem(item.id, { price: next });
                                toast.success(`Updated price for ${item.title}.`);
                              }
                            }}
                            aria-label={`Price for ${item.title}`}
                            className="w-24 rounded-md border border-input bg-card px-2 py-0.5 text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateMarketItem(item.id, { inStock: !item.inStock });
                              toast.success(
                                item.inStock
                                  ? `${item.title} marked Out of stock.`
                                  : `${item.title} back In stock.`,
                              );
                            }}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              item.inStock
                                ? 'bg-secondary/15 text-secondary'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {item.inStock ? 'In stock' : 'Out of stock'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        deleteMarketItem(item.id);
                        toast.success(`Removed ${item.title}.`);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
