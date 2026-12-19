import { useMemo, useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { MapPin, Minus, Plus, RotateCcw, Store } from 'lucide-react';
import {
  CAMPUS_LANDMARKS,
  MARKET_ZONES,
  type CampusLandmark,
  type LandmarkCategory,
  type MarketZoneId,
} from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/map')({
  head: () =>
    pageHead(
      'Campus Map & Shop Locator — Campulse Market',
      'Interactive OAU campus schematic map and shop locator across New Buka, New Market, hostels, and faculties.',
    ),
  component: CampusMapPage,
});

const CATEGORY_PILLS: Array<{ id: LandmarkCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All locations' },
  { id: 'markets', label: 'Markets & SUB' },
  { id: 'faculties', label: 'Faculties & departments' },
  { id: 'admin', label: 'Administration' },
  { id: 'hostels', label: 'Hostels' },
  { id: 'community', label: 'Community & services' },
];

function pinColor(category: LandmarkCategory): string {
  switch (category) {
    case 'markets':
      return 'bg-amber-400 text-slate-950 border-amber-600';
    case 'hostels':
      return 'bg-emerald-500 text-white border-emerald-700';
    case 'faculties':
      return 'bg-sky-500 text-white border-sky-700';
    case 'admin':
      return 'bg-primary text-primary-foreground border-slate-900';
    case 'community':
      return 'bg-teal-600 text-white border-teal-800';
  }
}

function CampusMapPage() {
  const { shops } = useMarket();
  const [zone, setZone] = useState<MarketZoneId | 'all'>('all');
  const [category, setCategory] = useState<LandmarkCategory | 'all'>('all');
  const [zoom, setZoom] = useState(100);
  const [selectedLandmark, setSelectedLandmark] = useState<CampusLandmark | null>(
    CAMPUS_LANDMARKS[0],
  );

  const visibleLandmarks = useMemo(() => {
    return CAMPUS_LANDMARKS.filter((lm) => {
      if (zone !== 'all' && lm.zone !== zone) return false;
      if (category !== 'all' && lm.category !== category) return false;
      return true;
    });
  }, [zone, category]);

  const visibleShops = useMemo(() => {
    return shops.filter((shop) => {
      if (zone !== 'all' && shop.zone !== zone) return false;
      return true;
    });
  }, [shops, zone]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Campus Market Map</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Pinpoint shops across New Buka, New Market, hostels, and faculty outposts.
          </p>
        </div>
        <Link to="/auth" className="text-xs font-bold text-secondary hover:underline">
          Sign in to suggest a location →
        </Link>
      </div>

      {/* Zone Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setZone('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            zone === 'all'
              ? 'bg-primary text-primary-foreground'
              : 'border border-border bg-card text-foreground hover:bg-muted'
          }`}
        >
          All zones
        </button>
        {MARKET_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setZone(z.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              zone === z.id
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {z.emoji} {z.name}
          </button>
        ))}
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setCategory(pill.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              category === pill.id
                ? 'bg-secondary text-secondary-foreground'
                : 'border border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Interactive Schematic Map */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5 text-xs">
          <span className="font-semibold text-muted-foreground">
            Campus schematic · not to scale
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(80, z - 20))}
              aria-label="Zoom out"
              className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="min-w-11 text-center font-bold">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(160, z + 20))}
              aria-label="Zoom in"
              className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
            >
              <Plus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              aria-label="Reset zoom"
              className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="relative h-96 overflow-auto bg-[#f4f6f1]">
          <div
            className="relative h-full w-full min-w-[640px] origin-center transition-transform"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            {/* Schematic campus roads */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            >
              <path d="M12 86 Q 35 62, 50 48 T 82 24" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
              <path d="M18 38 Q 42 42, 76 52" fill="none" stroke="#94a3b8" strokeWidth="1" />
              <path d="M32 66 L 46 62 L 64 55" fill="none" stroke="#eab308" strokeWidth="0.9" strokeDasharray="2 1.5" />
            </svg>

            {visibleLandmarks.map((lm) => {
              const active = selectedLandmark?.id === lm.id;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => setSelectedLandmark(lm)}
                  style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-xs transition hover:scale-110 ${pinColor(
                    lm.category,
                  )} ${active ? 'ring-2 ring-secondary ring-offset-2' : ''}`}
                >
                  {lm.name.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-4 py-3 text-xs">
          <span className="font-semibold text-muted-foreground">
            {CAMPUS_LANDMARKS.length} key OAU landmarks pinned · full directory below.
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-amber-400" /> Central markets
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-emerald-500" /> Hostels
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-sky-500" /> Faculties
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-primary" /> Admin
            </span>
          </div>
        </div>
      </section>

      {selectedLandmark && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-secondary/10 p-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="size-5 text-secondary" />
            <div>
              <p className="text-sm font-bold">{selectedLandmark.name}</p>
              <p className="text-xs text-muted-foreground">
                Category: {selectedLandmark.category} ·{' '}
                {shops.filter((s) => s.landmark === selectedLandmark.name).length} shop(s) pinned
              </p>
            </div>
          </div>
          <Link to="/market" className="text-xs font-bold text-secondary hover:underline">
            Browse marketplace →
          </Link>
        </div>
      )}

      {/* All shops directory */}
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">All shops ({visibleShops.length})</h2>
        {visibleShops.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No shops listed here yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleShops.map((shop) => (
              <div
                key={shop.id}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Store className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{shop.name}</p>
                  <p className="text-xs text-muted-foreground">{shop.locationNote}</p>
                  <p className="mt-1 text-[11px] font-semibold text-secondary">{shop.category}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
