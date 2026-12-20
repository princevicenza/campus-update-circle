import { useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, Plus, ShieldCheck, Store } from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { useStudent } from '@/components/campus/AuthProvider';
import {
  CAMPUS_LANDMARKS,
  MARKET_ZONES,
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
  }),
  head: () =>
    pageHead(
      'Shop Desk — Campulse Market',
      'Claim your New Buka room or campus shop, add products, and receive escrow-protected payments.',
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
  const { block, room, zone: searchZone } = Route.useSearch();
  const { shops, items, registerShop, addMarketItem } = useMarket();

  const initialSpotId = resolveBukaSpotId(block, room);
  const initialNote = formatSpotNote(block, room);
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
  const [category, setCategory] = useState('Food & Canteen');
  const [ownerName, setOwnerName] = useState('');

  // Add item form
  const [selectedShopId, setSelectedShopId] = useState(shops[0]?.id ?? '');
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemEmoji, setItemEmoji] = useState('🛍️');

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
    });
    setSelectedShopId(created.id);
    setShopName('');
    toast.success(`${created.name} is now live on Campulse Market!`);
  }

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(itemPrice);
    const targetShop = shops.find((s) => s.id === selectedShopId) ?? shops[0];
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
      tags: [itemTitle.trim().toLowerCase(), targetShop.landmark.toLowerCase()],
    });

    setItemTitle('');
    setItemPrice('');
    setItemDesc('');
    toast.success(`Added ${itemTitle.trim()} to ${targetShop.name}.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">Vendor Portal</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Shop Desk</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Claim a New Buka room or campus shop, and publish items with escrow protection.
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

          <div className="space-y-1">
            <label className="text-xs font-bold">Exact line / room note</label>
            <input
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
              placeholder="e.g. New Market · Line 2, Shop 8"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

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
              onChange={(e) => setSelectedShopId(e.target.value)}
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
              <label className="text-xs font-bold">Icon</label>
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

          <button
            type="submit"
            className="w-full rounded-xl bg-secondary py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90"
          >
            Publish Item
          </button>

          <p className="text-[11px] text-muted-foreground">
            Currently listing {items.length} active items across {shops.length} campus shops. Last
            added item price format: {formatNaira(Number(itemPrice) || 0)}.
          </p>
        </form>
      </div>
    </div>
  );
}
