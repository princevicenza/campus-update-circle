import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Clock, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SAFE_ZONES } from '@/lib/market/data';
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

      {/* Schematic Map */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground">
          <span>Campus schematic · not to scale</span>
          <span>100%</span>
        </div>

        <div className="relative h-72 bg-[#f4f6f1]">
          {SAFE_ZONES.map((zone, idx) => {
            const selected = zone.id === activeZone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedId(zone.id)}
                style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-xs transition ${
                  selected
                    ? 'border-secondary bg-secondary text-secondary-foreground scale-105'
                    : 'border-border bg-card text-foreground hover:border-secondary'
                }`}
              >
                <span>{idx + 1}.</span>
                <span>{zone.name}</span>
              </button>
            );
          })}
        </div>
      </section>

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
