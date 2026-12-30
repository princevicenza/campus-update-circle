import { useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, MapPin, Store } from 'lucide-react';
import { NEW_MARKET_ZONES } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/new-market')({
  head: () =>
    pageHead(
      'New Market Directory - Zones A–F | Campulse Market',
      'Browse OAU New Market (374 stalls) organized across Zones A–F and numbered blocks, or claim your shop.',
    ),
  component: NewMarketDirectoryPage,
});

function NewMarketDirectoryPage() {
  const { shops } = useMarket();
  const [selectedZoneId, setSelectedZoneId] = useState<string>('all');

  const totalStalls = NEW_MARKET_ZONES.reduce((sum, z) => sum + z.stallCount, 0);
  const newMarketShops = shops.filter((s) => s.zone === 'new-market');
  const visibleZones =
    selectedZoneId === 'all'
      ? NEW_MARKET_ZONES
      : NEW_MARKET_ZONES.filter((z) => z.id === selectedZoneId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">
            New Market Directory
          </p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            New Market · Zones A–F
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {newMarketShops.length} registered on Campulse Market · {totalStalls} total stalls across
            6 zones
          </p>
        </div>
        <Link
          to="/market/map"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary hover:underline"
        >
          <MapPin className="size-3.5" />
          View on Campus Map →
        </Link>
      </div>

      {/* Zone Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedZoneId('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            selectedZoneId === 'all'
              ? 'bg-secondary text-secondary-foreground'
              : 'border border-border bg-card text-foreground hover:bg-muted'
          }`}
        >
          All Zones ({NEW_MARKET_ZONES.length})
        </button>
        {NEW_MARKET_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setSelectedZoneId(z.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedZoneId === z.id
                ? 'bg-secondary text-secondary-foreground'
                : 'border border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {z.zoneLabel}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {visibleZones.map((zone) => {
          const zoneShops = newMarketShops.filter((s) =>
            s.locationNote.toLowerCase().includes(zone.zoneLabel.toLowerCase()),
          );

          return (
            <section
              key={zone.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-2xs"
            >
              <div className="mb-4 flex flex-col justify-between gap-1 border-b border-border pb-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold">{zone.zoneLabel}</h2>
                  <p className="text-xs text-muted-foreground">Known for: {zone.knownFor}</p>
                </div>
                <span className="text-xs font-bold text-muted-foreground">
                  {zone.blocks.length} blocks · ~{zone.stallCount} stalls
                </span>
              </div>

              {zoneShops.length > 0 && (
                <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {zoneShops.map((shop) => (
                    <div
                      key={shop.id}
                      className="rounded-xl border border-secondary/35 bg-secondary/5 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 font-extrabold text-secondary">
                          <CheckCircle2 className="size-3.5" />
                          Registered
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {shop.category}
                        </span>
                      </div>
                      <p className="mt-1.5 font-bold text-foreground">{shop.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{shop.locationNote}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
                {zone.blocks.map((blockNum) => {
                  const blockShops = zoneShops.filter((s) =>
                    s.locationNote.toLowerCase().includes(`block ${blockNum}`),
                  );
                  return (
                    <div
                      key={blockNum}
                      className="flex flex-col justify-between rounded-xl border border-dashed border-border bg-background p-3 text-xs"
                    >
                      <div>
                        <span className="font-extrabold">Block {blockNum}</span>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          ~{Math.round(zone.stallCount / zone.blocks.length)} stalls ·{' '}
                          {blockShops.length > 0
                            ? `${blockShops.length} ${blockShops.length === 1 ? 'stall' : 'stalls'} live`
                            : 'Open for stalls'}
                        </p>
                      </div>
                      <Link
                        to="/market/vendor"
                        search={{
                          zone: 'new-market',
                          nmZone: zone.zoneLabel,
                          nmBlock: String(blockNum),
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:underline"
                      >
                        <Store className="size-3" />
                        + Register stall →
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
