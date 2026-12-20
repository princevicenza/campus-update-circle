import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Clock, ExternalLink, MapPin, Navigation, ShieldAlert, ShieldCheck } from 'lucide-react';
import { OauMap, type MapPinItem } from '@/components/market/OauMap';
import { SAFE_ZONES, googleMapsDirectionsUrl } from '@/lib/market/data';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/safe-zones')({
  head: () =>
    pageHead(
      'Campus Safe Meetup Zones — Campulse Market',
      'Recommended well-lit OAU campus spots for inspecting items and sharing your 4-digit escrow handover PIN.',
    ),
  component: SafeZonesPage,
});

function SafeZonesPage() {
  const [selectedId, setSelectedId] = useState(SAFE_ZONES[0].id);
  const activeZone = SAFE_ZONES.find((z) => z.id === selectedId) ?? SAFE_ZONES[0];

  const pins: MapPinItem[] = useMemo(
    () =>
      SAFE_ZONES.map((z, idx) => ({
        id: z.id,
        label: `${idx + 1}. ${z.name}`,
        lat: z.lat,
        lng: z.lng,
        badgeClassName: 'bg-emerald-600 text-white border-emerald-800',
      })),
    [],
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Escrow Handover Guide
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Campus Safe Meetup Zones</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Always meet in busy, well-lit campus locations before confirming your handover PIN.
        </p>
      </div>

      {/* Golden Rule Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-400/50 bg-accent/25 p-4 text-sm font-semibold text-foreground">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-700" />
        <p>
          Golden rule: inspect first, then share your 4-digit PIN. Never give the PIN before you
          have the item.
        </p>
      </div>

      {/* Real OAU OpenStreetMap */}
      <OauMap
        pins={pins}
        selectedId={activeZone.id}
        onSelectPin={setSelectedId}
        heightClassName="h-80"
      />

      {/* Selected Zone Directions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-secondary/10 p-4">
        <div>
          <p className="text-sm font-bold">{activeZone.name}</p>
          <p className="text-xs text-muted-foreground">{activeZone.description}</p>
        </div>
        <a
          href={googleMapsDirectionsUrl(activeZone.lat, activeZone.lng)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3.5 py-2 text-xs font-bold text-secondary-foreground hover:opacity-90"
        >
          <Navigation className="size-3.5" />
          Walking Directions
          <ExternalLink className="size-3" />
        </a>
      </div>

      {/* 5 Interactive Zone Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SAFE_ZONES.map((zone, idx) => {
          const selected = zone.id === activeZone.id;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => setSelectedId(zone.id)}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                selected
                  ? 'border-secondary bg-secondary/10 shadow-xs'
                  : 'border-border bg-card hover:border-secondary/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                    {idx + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary">
                    <ShieldCheck className="size-3.5" />
                    Safe Zone
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold">{zone.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {zone.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" />
                  {zone.hours}
                </span>
                <span className="inline-flex items-center gap-1 text-secondary">
                  <MapPin className="size-3.5" />
                  {zone.bestFor}
                </span>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}
