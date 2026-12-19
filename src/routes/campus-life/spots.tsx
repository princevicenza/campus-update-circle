import { createFileRoute } from '@tanstack/react-router';
import { Clock, ExternalLink, MapPin, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { CAMPUS_SPOTS, type SpotCategory } from '@/lib/campus-life/data';

export const Route = createFileRoute('/campus-life/spots')({
  component: CampusLifeSpotsPage,
});

const CATEGORIES: SpotCategory[] = ['All', 'Buka', 'SUB', 'Town', 'Night Chow'];

function CampusLifeSpotsPage() {
  const [category, setCategory] = useState<SpotCategory>('All');

  const filtered =
    category === 'All'
      ? CAMPUS_SPOTS
      : CAMPUS_SPOTS.filter((s) => s.category === category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <UtensilsCrossed className="size-3.5" />
            Ife Life
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Where Great Ifes eat, hang and survive the night
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Trusted Buka joints, SUB grills, Mayfair hangouts, and midnight TDB chow.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={
                category === cat
                  ? 'rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground'
                  : 'rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10'
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((spot) => (
          <article
            key={spot.id}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-bold text-secondary">
                  {spot.category}
                </span>
                <span className="text-xs font-bold text-primary">{spot.priceRange}</span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-white">
                {spot.name}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {spot.description}
              </p>
            </div>

            <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-primary" />
                <span>{spot.hours}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <MapPin className="size-3.5 shrink-0 text-secondary" />
                  {spot.location}
                </span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.mapsQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Directions <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
