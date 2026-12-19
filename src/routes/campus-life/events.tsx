import { createFileRoute } from '@tanstack/react-router';
import {
  Bookmark,
  CalendarDays,
  Clock,
  ExternalLink,
  List,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  CAMPUS_LIFE_EVENTS,
  SEMESTER_WEEKS,
  type EventCategory,
} from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/events')({
  component: CampusLifeEventsPage,
});

const EVENT_CATEGORIES: EventCategory[] = [
  'All',
  'Hall Week',
  'Governance',
  'Arts',
  'Sports',
];

function CampusLifeEventsPage() {
  const { week, savedEventIds, toggleSaveEvent } = useCampusLife();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [category, setCategory] = useState<EventCategory>('All');

  const filtered =
    category === 'All'
      ? CAMPUS_LIFE_EVENTS
      : CAMPUS_LIFE_EVENTS.filter((e) => e.category === category);

  // November 2026 starts on Sunday (30 days)
  const novemberDays = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <CalendarDays className="size-3.5" />
            Events &amp; Calendar
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            A Semester in Great Ife
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {savedEventIds.length} saved · Game week {week}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView('list')}
            className={
              view === 'list'
                ? 'inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground'
                : 'inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-slate-300'
            }
          >
            <List className="size-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={
              view === 'calendar'
                ? 'inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground'
                : 'inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-slate-300'
            }
          >
            <CalendarDays className="size-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {/* 12-week Horizontal Timeline */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-2.5 min-w-max">
          {SEMESTER_WEEKS.map((w) => {
            const active = w.week === week;
            return (
              <div
                key={w.week}
                className={
                  active
                    ? 'w-52 rounded-xl border border-primary bg-primary/15 p-3'
                    : 'w-52 rounded-xl border border-border bg-card p-3'
                }
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    active ? 'text-primary' : 'text-secondary'
                  }`}
                >
                  Week {w.week} {active ? '· Current' : ''}
                </span>
                <p className="mt-1 text-xs font-semibold text-white">{w.summary}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-2">
        {EVENT_CATEGORIES.map((cat) => (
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

      {view === 'calendar' && (
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 className="font-display text-base font-bold text-white">
            November 2026
          </h2>
          <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
            {novemberDays.map((day) => {
              const dayEvents = filtered.filter((e) => e.dayOfMonth === day);
              return (
                <div
                  key={day}
                  className={`min-h-16 rounded-lg border p-1.5 text-left ${
                    dayEvents.length > 0
                      ? 'border-primary/50 bg-primary/10'
                      : 'border-border bg-background/40'
                  }`}
                >
                  <span className="text-[11px] font-bold text-slate-300">{day}</span>
                  {dayEvents.map((ev) => (
                    <p
                      key={ev.id}
                      className="mt-1 truncate rounded bg-secondary/20 px-1 py-0.5 text-[9px] font-bold text-secondary"
                      title={ev.title}
                    >
                      {ev.title}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Event Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((ev) => {
          const saved = savedEventIds.includes(ev.id);
          return (
            <article
              key={ev.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-bold text-secondary">
                    {ev.category} · Week {ev.week}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      toggleSaveEvent(ev.id);
                      toast.success(
                        saved ? 'Removed from saved events' : 'Saved to your campus calendar',
                      );
                    }}
                    className={
                      saved
                        ? 'inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground'
                        : 'inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10'
                    }
                  >
                    <Bookmark className="size-3" />
                    {saved ? 'Saved' : 'Save'}
                  </button>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-white">
                  {ev.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {ev.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5 text-primary" />
                    {ev.dateLabel} · {ev.time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-secondary" />
                    {ev.venue}
                  </span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.mapsQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Directions <ExternalLink className="size-3" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
