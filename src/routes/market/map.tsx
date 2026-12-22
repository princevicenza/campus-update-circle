import { useMemo, useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ExternalLink, MapPin, Navigation, Search, Store } from 'lucide-react';
import { OauMap, type MapPinItem } from '@/components/market/OauMap';
import {
  CAMPUS_LANDMARKS,
  MARKET_ZONES,
  googleMapsDirectionsUrl,
  type LandmarkCategory,
  type MarketZoneId,
} from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/map')({
  head: () =>
    pageHead(
      'Campus Map & Shop Locator — Campulse Market',
      'Interactive OAU campus map and shop locator across New Buka, New Market, hostels, and faculties.',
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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(CAMPUS_LANDMARKS[0].id);

  const visibleLandmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAMPUS_LANDMARKS.filter((lm) => {
      if (zone !== 'all' && lm.zone !== zone) return false;
      if (category !== 'all' && lm.category !== category) return false;
      if (q && !lm.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [zone, category, searchQuery]);

  const mapPins: MapPinItem[] = useMemo(
    () =>
      visibleLandmarks.map((lm) => ({
        id: lm.id,
        label: lm.name.split(' (')[0],
        lat: lm.lat,
        lng: lm.lng,
        badgeClassName: pinColor(lm.category),
      })),
    [visibleLandmarks],
  );

  const selectedLandmark =
    CAMPUS_LANDMARKS.find((lm) => lm.id === selectedId) ?? visibleLandmarks[0] ?? null;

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
            Trace real OAU roads, hostels, and faculties to find every vendor and get walking
            directions.
          </p>
        </div>
        <Link to="/market/join" className="text-xs font-bold text-secondary hover:underline">
          Sign in to suggest a location →
        </Link>
      </div>

      {/* Search Location */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search OAU building or faculty (e.g. Social Sciences, Arts, Fajuyi)..."
          aria-label="Search OAU campus locations"
          className="w-full rounded-xl border border-input bg-card py-2.5 pl-10 pr-3 text-xs font-medium shadow-2xs"
        />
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

      {/* Real OpenStreetMap Campus Map */}
      <div className="space-y-2">
        <OauMap pins={mapPins} selectedId={selectedId} onSelectPin={setSelectedId} />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
          <span className="font-semibold text-muted-foreground">
            {visibleLandmarks.length} OAU landmarks shown · click any pin to trace or get walking
            directions.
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
      </div>

      {selectedLandmark && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-secondary/10 p-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="size-5 text-secondary" />
            <div>
              <p className="text-sm font-bold">{selectedLandmark.name}</p>
              <p className="text-xs text-muted-foreground">
                GPS: {selectedLandmark.lat.toFixed(4)}° N, {selectedLandmark.lng.toFixed(4)}° E ·{' '}
                {shops.filter((s) => s.landmark === selectedLandmark.name).length} shop(s) pinned
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={googleMapsDirectionsUrl(selectedLandmark.lat, selectedLandmark.lng)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3.5 py-2 text-xs font-bold text-secondary-foreground hover:opacity-90"
            >
              <Navigation className="size-3.5" />
              Walking Directions
              <ExternalLink className="size-3" />
            </a>
            <Link to="/market" className="text-xs font-bold text-secondary hover:underline">
              Browse shops →
            </Link>
          </div>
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
            {visibleShops.map((shop) => {
              const lm = CAMPUS_LANDMARKS.find((l) => l.name === shop.landmark);
              return (
                <div
                  key={shop.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Store className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{shop.name}</p>
                      <p className="text-xs text-muted-foreground">{shop.locationNote}</p>
                      <p className="mt-1 text-[11px] font-semibold text-secondary">
                        {shop.category}
                      </p>
                    </div>
                  </div>
                  {lm && (
                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSelectedId(lm.id)}
                        className="font-bold text-primary hover:underline"
                      >
                        Focus on map
                      </button>
                      <a
                        href={googleMapsDirectionsUrl(lm.lat, lm.lng)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-secondary hover:underline"
                      >
                        Directions <ExternalLink className="size-3" />
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
