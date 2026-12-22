import { Fragment, useMemo, useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useStudent } from '@/components/campus/AuthProvider';
import {
  CAMPUS_LANDMARKS,
  INITIAL_ITEMS,
  INITIAL_SHOPS,
  MARKET_ZONES,
  formatNaira,
  type MarketItem,
  type MarketZoneId,
} from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { campusQuery } from '@/lib/campus/queries';
import { InFeedAdSlot } from '@/components/campus/Advertise';

export const Route = createFileRoute('/market/')({
  component: MarketHomePage,
});

function MarketHomePage() {
  const { user } = useStudent();
  const { data: campus } = useQuery(campusQuery);
  const { shops, items, activeGlobalPromo, addToCart } = useMarket();

  function effectivePrice(price: number): number {
    if (!activeGlobalPromo) return price;
    return price + Math.round((price * activeGlobalPromo.discountPct) / 100);
  }

  const [query, setQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<MarketZoneId | 'all'>('all');
  const [selectedLandmark, setSelectedLandmark] = useState<string>('all');
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number>(100000);
  const [aiPrompt, setAiPrompt] = useState('');
  const [detailItem, setDetailItem] = useState<MarketItem | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredShops = useMemo(() => {
    return shops.filter((shop) => {
      if (selectedZone !== 'all' && shop.zone !== selectedZone) return false;
      if (selectedLandmark !== 'all' && shop.landmark !== selectedLandmark) return false;
      if (normalizedQuery) {
        const hay = `${shop.name} ${shop.locationNote} ${shop.category} ${shop.landmark}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) {
          const shopHasMatchingItem = items.some(
            (item) =>
              item.shopId === shop.id &&
              `${item.title} ${item.description} ${item.tags.join(' ')}`
                .toLowerCase()
                .includes(normalizedQuery),
          );
          if (!shopHasMatchingItem) return false;
        }
      }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [shops, items, selectedZone, selectedLandmark, normalizedQuery]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedShopId && item.shopId !== selectedShopId) return false;
      if (selectedZone !== 'all' && item.zone !== selectedZone) return false;
      if (selectedLandmark !== 'all' && item.landmark !== selectedLandmark) return false;
      if (item.price > maxPrice) return false;
      if (normalizedQuery) {
        const shop = shops.find((s) => s.id === item.shopId);
        const hay = `${item.title} ${item.description} ${item.category} ${item.landmark} ${item.tags.join(' ')} ${shop?.name ?? ''} ${shop?.locationNote ?? ''}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [items, shops, selectedShopId, selectedZone, selectedLandmark, maxPrice, normalizedQuery]);

  const aiMatches = useMemo(() => {
    const prompt = aiPrompt.trim().toLowerCase();
    if (!prompt) return [];
    const tokens = prompt.split(/\s+/).filter((t) => t.length > 2);
    if (!tokens.length) return [];
    return items
      .map((item) => {
        const shop = shops.find((s) => s.id === item.shopId);
        const text = `${item.title} ${item.description} ${item.category} ${item.landmark} ${item.tags.join(' ')} ${shop?.name ?? ''}`.toLowerCase();
        const score = tokens.reduce((acc, tok) => (text.includes(tok) ? acc + 1 : acc), 0);
        return { item, shop, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [aiPrompt, items, shops]);

  return (
    <div className="space-y-6">
      {/* 1. Hero Banner Card */}
      {activeGlobalPromo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-xs font-bold text-secondary">
          <span>
            🏷️ Have a promo code? Enter it at checkout to waive the {activeGlobalPromo.discountPct}%
            platform fee!
          </span>
        </div>
      )}
      <section className="market-hero-gradient rounded-2xl p-6 text-white shadow-md sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">
          Obafemi Awolowo University · Ile-Ife
        </p>
        <h1 className="mt-2 max-w-2xl text-2xl font-extrabold leading-tight sm:text-4xl">
          Every campus shop, mapped. Every naira, protected.
        </h1>

        <div className="mt-5 max-w-2xl">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 size-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try "amala", "power bank" "car wash" or "Block A"'
              aria-label="Search campus shops and items"
              className="w-full rounded-xl bg-white py-3.5 pl-11 pr-10 text-sm font-medium text-foreground shadow-sm placeholder:text-muted-foreground focus:outline-2 focus:outline-secondary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold text-white/90 sm:gap-5">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-accent" />
            Escrow checkout
          </span>
          <span className="inline-flex items-center gap-1.5">
            <KeyRound className="size-4 text-accent" />
            4-digit handover PIN
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-accent" />
            Line &amp; shop locator
          </span>
        </div>
      </section>

      {/* 2. Ask Campus AI Card */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <Sparkles className="size-4" />
              </span>
              <h2 className="text-base font-bold">Ask Campus AI</h2>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Describe what you need in your own words and we&apos;ll match real items from campus
              shops.
            </p>
          </div>
          {!user && (
            <Link
              to="/market/join"
              className="shrink-0 text-xs font-bold text-secondary hover:underline"
            >
              Sign in to use Campus AI →
            </Link>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='e.g. "I need hot amala near Block A" or "20000mah power bank"'
            className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-2 focus:outline-secondary"
          />
          {aiPrompt && (
            <button
              type="button"
              onClick={() => setAiPrompt('')}
              className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              Clear
            </button>
          )}
        </div>

        {aiMatches.length > 0 && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {aiMatches.map(({ item, shop }) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">
                    {item.emoji} {item.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {shop?.name} · {formatNaira(item.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(item.id);
                    toast.success(`Added ${item.title} to cart.`);
                  }}
                  className="shrink-0 rounded-lg bg-secondary px-2.5 py-1.5 text-[11px] font-bold text-secondary-foreground hover:opacity-90"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. 4 Zone Filter Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: New Buka links directly to /market/buka */}
        <Link
          to="/market/buka"
          className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition hover:border-secondary/60 hover:shadow-sm"
        >
          <div>
            <div className="flex items-center gap-2 text-base font-bold">
              <span>{MARKET_ZONES[0].emoji}</span>
              <span>{MARKET_ZONES[0].name}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{MARKET_ZONES[0].subtitle}</p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary group-hover:underline">
            See blocks &amp; rooms <ArrowRight className="size-3.5" />
          </span>
        </Link>

        {/* Cards 2-4: Clickable zone filter buttons */}
        {MARKET_ZONES.slice(1).map((zone) => {
          const active = selectedZone === zone.id;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => setSelectedZone(active ? 'all' : zone.id)}
              className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-secondary bg-secondary/10 shadow-xs'
                  : 'border-border bg-card hover:border-secondary/50 hover:shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-base font-bold">
                  <span>{zone.emoji}</span>
                  <span>{zone.name}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{zone.subtitle}</p>
              </div>
              <span className="mt-3 text-[11px] font-bold text-secondary">
                {active ? 'Showing this zone (tap to reset)' : 'Filter zone →'}
              </span>
            </button>
          );
        })}
      </section>

      {/* 4. Filter Controls Bar */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor="landmark-filter" className="text-xs font-bold text-muted-foreground">
            Landmark
          </label>
          <select
            id="landmark-filter"
            value={selectedLandmark}
            onChange={(e) => setSelectedLandmark(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2 text-sm font-medium focus:outline-2 focus:outline-secondary"
          >
            <option value="all">All campus</option>
            {CAMPUS_LANDMARKS.map((lm) => (
              <option key={lm.id} value={lm.name}>
                {lm.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 sm:max-w-sm">
          <div className="flex items-center justify-between text-xs font-bold">
            <label htmlFor="max-price-slider" className="text-muted-foreground">
              Max price
            </label>
            <span className="text-foreground">{formatNaira(maxPrice)}</span>
          </div>
          <input
            id="max-price-slider"
            type="range"
            min={500}
            max={100000}
            step={500}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-secondary"
          />
        </div>

        {(selectedZone !== 'all' || selectedLandmark !== 'all' || selectedShopId || maxPrice < 100000) && (
          <button
            type="button"
            onClick={() => {
              setSelectedZone('all');
              setSelectedLandmark('all');
              setSelectedShopId(null);
              setMaxPrice(100000);
            }}
            className="self-start rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted sm:self-end"
          >
            Reset filters
          </button>
        )}
      </section>

      {/* 5. Shops Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold">Shops ({filteredShops.length})</h2>
          <div className="flex items-center gap-4 text-xs font-bold text-secondary">
            <Link to="/market/buka" className="hover:underline">
              New Buka rooms →
            </Link>
            <Link to="/market/new-market" className="hover:underline">
              New Market zones →
            </Link>
            <Link to="/market/map" className="hover:underline">
              Map →
            </Link>
          </div>
        </div>

        {filteredShops.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No shops match. Try another zone or landmark.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredShops.map((shop) => {
              const isSelected = selectedShopId === shop.id;
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => setSelectedShopId(isSelected ? null : shop.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-secondary bg-secondary/5 shadow-sm'
                      : 'border-border bg-card hover:border-secondary/50 hover:shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {shop.imageUrl ? (
                          <img
                            src={shop.imageUrl}
                            alt={shop.name}
                            className="size-9 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Store className="size-4" />
                          </span>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-bold leading-snug">{shop.name}</h3>
                            {shop.isFeatured && (
                              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-600">
                                ⭐ Featured
                              </span>
                            )}
                            {shop.isPro && (
                              <span className="rounded-full bg-secondary/15 px-1.5 py-0.5 text-[10px] font-extrabold text-secondary">
                                Pro
                              </span>
                            )}
                            {INITIAL_SHOPS.some((s) => s.id === shop.id) && (
                              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                                Sample
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-muted-foreground">
                            {shop.category}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-bold text-secondary">
                        <Star className="size-3 fill-current" />
                        {shop.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0 text-secondary" />
                      <span>{shop.locationNote}</span>
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-secondary">
                      <CheckCircle2 className="size-3.5" />
                      {shop.isOpen ? 'Open now' : 'Closed'}
                    </span>
                    <span className="text-muted-foreground">
                      {isSelected ? 'Filtering items ✓' : 'View items →'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Fresh on campus / Matching items */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">
            {normalizedQuery ? 'Matching items' : 'Fresh on campus'}
          </h2>
          <span className="text-xs font-semibold text-muted-foreground">
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No items match your current filters. Try raising the max price or clearing your search.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredItems.map((item, i) => {
              const shop = shops.find((s) => s.id === item.shopId);
              return (
                <Fragment key={item.id}>
                <article
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-3.5 transition hover:shadow-sm"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailItem(item)}
                      className="block w-full text-left"
                    >
                      <div className="flex aspect-4/3 items-center justify-center overflow-hidden rounded-xl bg-muted/60 text-4xl">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span aria-hidden>{item.emoji}</span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                            {item.inStock ? (item.condition ?? item.category) : 'Out of stock'}
                          </span>
                          {INITIAL_ITEMS.some((d) => d.id === item.id) && (
                            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                              Sample
                            </span>
                          )}
                        </div>
                        <span className="truncate text-[10px] font-semibold text-muted-foreground">
                          {item.landmark}
                        </span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 text-xs font-bold leading-snug hover:text-secondary sm:text-sm">
                        {item.title}
                      </h3>
                    </button>
                    <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                      {shop?.name ?? 'Campus Vendor'}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                    <span className="font-display text-sm font-extrabold text-foreground">
                      {formatNaira(effectivePrice(item.price))}
                    </span>
                    <button
                      type="button"
                      disabled={!item.inStock}
                      onClick={() => {
                        addToCart(item.id);
                        toast.success(`Added ${item.title} to cart.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-secondary px-2.5 py-1.5 text-[11px] font-bold text-secondary-foreground transition hover:opacity-90 disabled:opacity-45"
                    >
                      <Plus className="size-3.5" />
                      {item.inStock ? 'Add' : 'Sold out'}
                    </button>
                  </div>
                </article>
                {(i + 1) % 5 === 0 && (
                  <InFeedAdSlot
                    ads={campus?.ads ?? []}
                    slot={Math.floor(i / 5)}
                    className="col-span-2 my-1 md:col-span-4 lg:col-span-5"
                  />
                )}
                </Fragment>
              );
            })}
          </div>
        )}
      </section>

      {/* Item Detail Modal */}
      {detailItem && (() => {
        const shop = shops.find((s) => s.id === detailItem.shopId);
        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setDetailItem(null)}
          >
            <div
              className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative flex h-56 items-center justify-center bg-muted">
                {detailItem.imageUrl ? (
                  <img
                    src={detailItem.imageUrl}
                    alt={detailItem.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-6xl">{detailItem.emoji}</span>
                )}
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  aria-label="Close item details"
                  className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 font-bold text-secondary">
                    {detailItem.inStock ? (detailItem.condition ?? 'Available') : 'Out of stock'}
                  </span>
                  <span className="font-semibold text-muted-foreground">
                    {detailItem.landmark}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold leading-snug">{detailItem.title}</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {detailItem.description}
                </p>

                {shop && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs">
                    <div>
                      <p className="font-bold">{shop.name}</p>
                      <p className="text-[11px] text-muted-foreground">{shop.locationNote}</p>
                    </div>
                    {shop.ownerId && shop.ownerId !== user?.id && (
                      <Link
                        to="/messages"
                        search={{ to: shop.ownerId }}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-primary-foreground"
                      >
                        <MessageSquare className="size-3.5" />
                        Message
                      </Link>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="font-display text-xl font-extrabold">
                    {formatNaira(effectivePrice(detailItem.price))}
                  </span>
                  <button
                    type="button"
                    disabled={!detailItem.inStock}
                    onClick={() => {
                      addToCart(detailItem.id);
                      toast.success(`Added ${detailItem.title} to cart.`);
                      setDetailItem(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-5 py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90 disabled:opacity-45"
                  >
                    <Plus className="size-4" />
                    {detailItem.inStock ? 'Add to Cart' : 'Sold out'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
