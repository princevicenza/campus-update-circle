import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ArrowRight,
  Award,
  BatteryCharging,
  CalendarDays,
  Coins,
  ExternalLink,
  Flame,
  GraduationCap,
  MapPin,
  Music,
  Play,
  Sparkles,
  Square,
  UtensilsCrossed,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACHIEVEMENT_BADGES,
  CAMPUS_LIFE_EVENTS,
  GREAT_IFE_ANTHEM,
  SEMESTER_WEEKS,
} from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/')({
  component: CampusLifeHomePage,
});

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function CampusLifeHomePage() {
  const {
    week,
    cgpa,
    energy,
    coins,
    clout,
    campus,
    unlockedBadges,
    anthemPlaying,
    anthemTime,
    anthemDuration,
    toggleAnthem,
    seekAnthem,
  } = useCampusLife();
  const [showLyrics, setShowLyrics] = useState(false);
  const weekInfo = SEMESTER_WEEKS[week - 1] ?? SEMESTER_WEEKS[0];
  const upcomingEvents = CAMPUS_LIFE_EVENTS.slice(0, 3);

  const stats = [
    {
      label: 'CGPA',
      value: cgpa.toFixed(2),
      pct: Math.round((cgpa / 5) * 100),
      icon: GraduationCap,
      barClass: 'bg-secondary',
    },
    {
      label: 'Energy',
      value: `${energy}%`,
      pct: energy,
      icon: BatteryCharging,
      barClass: 'bg-emerald-400',
    },
    {
      label: 'Campus Coins',
      value: `₦PC ${coins.toLocaleString()}`,
      pct: Math.min(100, Math.round((coins / 3000) * 100)),
      icon: Coins,
      barClass: 'bg-primary',
    },
    {
      label: 'Clout',
      value: `${clout}`,
      pct: Math.min(100, Math.round((clout / 1100) * 100)),
      icon: Flame,
      barClass: 'bg-amber-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-[#13203b] via-[#101a2f] to-[#0b1221] p-6 sm:p-8 shadow-lg">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wider text-secondary">
          <Sparkles className="size-3.5" />
          <span>
            WEEK {week} · {weekInfo.phase}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
            {campus}
          </span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Great Ife, run your semester.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Find the best Buka, grab a TDB seat with working sockets, catch weekend hall events,
          walk the campus, and climb the governance desks from Undergraduate to SUG &amp; Senate.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/campus-life/play"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow transition hover:brightness-105"
          >
            <Play className="size-4 fill-current" />
            Play Great Ife
          </Link>
          <Link
            to="/campus-life/spots"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            <UtensilsCrossed className="size-4 text-primary" />
            Explore Ife Life
          </Link>
          <Link
            to="/campus-life/governance"
            className="inline-flex items-center gap-2 rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-sm font-semibold text-secondary transition hover:bg-secondary/20"
          >
            <Award className="size-4" />
            Governance Desks
          </Link>
        </div>
      </section>

      {/* Great Ife Anthem Banner */}
      <section className="overflow-hidden rounded-2xl border border-primary/30 bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 text-xs font-bold text-white sm:text-sm">
            <Music className="size-4 text-primary" />
            <span>Obafemi Awolowo University — Great Ife Anthem</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowLyrics((v) => !v)}
              className="rounded-full border border-border px-2.5 py-0.5 font-semibold text-slate-300 hover:border-primary hover:text-primary"
            >
              {showLyrics ? 'Hide lyrics' : 'Lyrics'}
            </button>
            <button
              type="button"
              onClick={toggleAnthem}
              className={
                anthemPlaying
                  ? 'inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 font-bold text-primary-foreground'
                  : 'inline-flex items-center gap-1 rounded-full bg-secondary/15 px-3 py-0.5 font-semibold text-secondary hover:bg-secondary/25'
              }
            >
              {anthemPlaying ? (
                <>
                  <Square className="size-3 fill-current" /> Pause
                </>
              ) : (
                <>
                  <Play className="size-3 fill-current" /> Listen
                </>
              )}
            </button>
            <a
              href="https://oauife.edu.ng"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-slate-400 hover:text-primary"
            >
              OAU <ExternalLink className="size-3" />
            </a>
          </div>
        </div>
        {(anthemPlaying || anthemTime > 0) && anthemDuration > 0 && (
          <div className="flex items-center gap-3 border-b border-border bg-background/40 px-4 py-2 text-[11px] text-slate-300">
            <span className="tabular-nums">{formatTime(anthemTime)}</span>
            <input
              type="range"
              min={0}
              max={anthemDuration}
              step={0.1}
              value={anthemTime}
              onChange={(e) => seekAnthem(Number(e.target.value))}
              aria-label="Anthem audio progress"
              className="h-1.5 flex-1 accent-primary cursor-pointer"
            />
            <span className="tabular-nums">{formatTime(anthemDuration)}</span>
          </div>
        )}
        {showLyrics && (
          <div className="border-b border-border bg-background/60 px-4 py-3 text-xs leading-relaxed text-slate-200">
            <p className="font-bold text-primary">Great Ife! Great Ife!</p>
            <p className="mt-1">
              Africa’s most beautiful campus — for learning and culture, sports and struggle!
              Great Ife! Great Ife! Aluta continua, Victoria ascerta!
            </p>
          </div>
        )}
        <div className="overflow-hidden bg-primary py-2 text-xs font-extrabold tracking-wide text-primary-foreground">
          <div className="life-marquee-track">
            <span className="px-6">{GREAT_IFE_ANTHEM}</span>
            <span className="px-6">{GREAT_IFE_ANTHEM}</span>
            <span className="px-6">{GREAT_IFE_ANTHEM}</span>
          </div>
        </div>
      </section>

      {/* Player Stats Row */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">{stat.label}</span>
                <Icon className="size-4 text-primary" />
              </div>
              <p className="mt-1.5 font-display text-2xl font-extrabold text-white">
                {stat.value}
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${stat.barClass}`}
                  style={{ width: `${stat.pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* This Week on Campus */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              This Week on Campus
            </h2>
            <p className="text-xs text-slate-400">{weekInfo.summary}</p>
          </div>
          <Link
            to="/campus-life/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Full calendar <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {upcomingEvents.map((ev) => (
            <Link
              key={ev.id}
              to="/campus-life/events"
              className="group rounded-2xl border border-border bg-card p-4 transition hover:border-primary/50"
            >
              <span className="inline-block rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-bold text-secondary">
                {ev.category}
              </span>
              <h3 className="mt-2.5 font-display text-base font-bold text-white group-hover:text-primary">
                {ev.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">{ev.description}</p>
              <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5 text-primary" />
                  {ev.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="size-3.5 text-secondary" />
                  {ev.venue}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Great Ife Trophies & Badges */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="size-4 text-primary" />
            <h2 className="font-display text-base font-bold text-white">
              Great Ife Trophies ({unlockedBadges.length}/{ACHIEVEMENT_BADGES.length})
            </h2>
          </div>
          <Link
            to="/campus-life/play"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Earn badges →
          </Link>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {ACHIEVEMENT_BADGES.map((badge) => {
            const unlocked = unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-3 text-xs ${
                  unlocked
                    ? 'border-primary/50 bg-primary/10'
                    : 'border-border bg-background/40 opacity-60'
                }`}
              >
                <p className={`font-bold ${unlocked ? 'text-primary' : 'text-slate-300'}`}>
                  {unlocked ? '🏆 ' : '🔒 '}
                  {badge.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
