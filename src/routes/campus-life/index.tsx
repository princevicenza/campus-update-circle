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
  Lock,
  MapPin,
  Music,
  Pause,
  Play,
  UtensilsCrossed,
} from 'lucide-react';
import { useState } from 'react';
import { StudentCharacter } from '@/components/campus-life/StudentCharacter';
import {
  ACHIEVEMENT_BADGES,
  CAMPUS_LIFE_EVENTS,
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
    level,
    week,
    cgpa,
    energy,
    coins,
    clout,
    campus,
    avatar,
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
      label: 'Current CGPA',
      value: cgpa.toFixed(2),
      sub: '5.00 scale',
      pct: Math.round((cgpa / 5) * 100),
      icon: GraduationCap,
      barClass: 'bg-emerald-500',
    },
    {
      label: 'Energy',
      value: `${energy}%`,
      sub: 'Daily stamina',
      pct: energy,
      icon: BatteryCharging,
      barClass: 'bg-zinc-200',
    },
    {
      label: 'Campus Balance',
      value: `₦PC ${coins.toLocaleString()}`,
      sub: 'Wallet funds',
      pct: Math.min(100, Math.round((coins / 3000) * 100)),
      icon: Coins,
      barClass: 'bg-amber-400',
    },
    {
      label: 'Campus Clout',
      value: `${clout}`,
      sub: 'Reputation',
      pct: Math.min(100, Math.round((clout / 1100) * 100)),
      icon: Flame,
      barClass: 'bg-zinc-400',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Editorial Hero with Student Character Card */}
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-zinc-400">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-400">
                {level} Level · Week {week}
              </span>
              <span>{weekInfo.phase}</span>
              <span className="text-zinc-600">·</span>
              <span>{campus}</span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Great Ife, run your semester.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
              Discover trusted Buka spots and overnight study hubs, track campus events, explore
              OAU in 3D as <strong className="text-zinc-200">{avatar.name}</strong>, and climb from 100L to Convocation.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/campus-life/play"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                <Play className="size-4 fill-current" />
                Open Simulator
              </Link>
              <Link
                to="/campus-life/campus"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:text-white"
              >
                Walk 3D Campus
              </Link>
              <Link
                to="/campus-life/spots"
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
              >
                <UtensilsCrossed className="size-4 text-zinc-400" />
                Spots
              </Link>
            </div>
          </div>

          {/* Student ID Card */}
          <Link
            to="/campus-life/campus"
            className="flex items-center gap-4 rounded-xl border border-border bg-zinc-950/70 p-4 transition hover:border-zinc-600 md:min-w-[270px]"
          >
            <StudentCharacter avatar={avatar} size={76} />
            <div className="min-w-0 text-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Active Student
              </span>
              <p className="mt-0.5 truncate font-display text-base font-bold text-white">
                {avatar.name}
              </p>
              <p className="truncate text-zinc-400">{avatar.department}</p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                {avatar.hall} · {avatar.outfit}
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Minimalist Great Ife Anthem Audio Bar */}
      <section className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleAnthem}
              aria-label={anthemPlaying ? 'Pause Great Ife Anthem' : 'Play Great Ife Anthem'}
              className="flex size-9 items-center justify-center rounded-full bg-white text-zinc-950 transition hover:bg-zinc-200"
            >
              {anthemPlaying ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="size-4 fill-current ml-0.5" />
              )}
            </button>
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <Music className="size-3.5 text-zinc-400" />
                Great Ife Anthem
              </p>
              <p className="text-xs text-zinc-400">
                Obafemi Awolowo University · Loops continuously
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setShowLyrics((v) => !v)}
              className="rounded-md border border-border px-3 py-1 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              {showLyrics ? 'Hide lyrics' : 'Lyrics'}
            </button>
            <a
              href="https://oauife.edu.ng"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
            >
              OAU <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {(anthemPlaying || anthemTime > 0) && anthemDuration > 0 && (
          <div className="flex items-center gap-3 border-t border-border px-5 py-2.5 text-[11px] text-zinc-400">
            <span className="tabular-nums">{formatTime(anthemTime)}</span>
            <input
              type="range"
              min={0}
              max={anthemDuration}
              step={0.1}
              value={anthemTime}
              onChange={(e) => seekAnthem(Number(e.target.value))}
              aria-label="Anthem audio progress"
              className="h-1 flex-1 accent-white cursor-pointer"
            />
            <span className="tabular-nums">{formatTime(anthemDuration)}</span>
          </div>
        )}

        {showLyrics && (
          <div className="border-t border-border bg-zinc-950/60 px-5 py-3.5 text-xs leading-relaxed text-zinc-300">
            <p className="font-semibold text-white">Great Ife! Great Ife!</p>
            <p className="mt-1">
              Africa’s most beautiful campus — for learning and culture, sports and struggle!
              Great Ife! Great Ife! Aluta continua, Victoria ascerta!
            </p>
          </div>
        )}
      </section>

      {/* Semester Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">{stat.label}</span>
                <Icon className="size-4 text-zinc-500" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">{stat.sub}</p>
              <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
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
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              This Week on Campus
            </h2>
            <p className="text-xs text-zinc-400">{weekInfo.summary}</p>
          </div>
          <Link
            to="/campus-life/events"
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white"
          >
            View calendar <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {upcomingEvents.map((ev) => (
            <Link
              key={ev.id}
              to="/campus-life/events"
              className="group rounded-xl border border-border bg-card p-5 transition hover:border-zinc-600"
            >
              <span className="text-[11px] font-medium text-emerald-400">
                {ev.category}
              </span>
              <h3 className="mt-1.5 font-display text-base font-semibold text-white group-hover:underline">
                {ev.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                {ev.description}
              </p>
              <div className="mt-4 flex items-center gap-3 border-t border-border pt-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5 text-zinc-500" />
                  {ev.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="size-3.5 text-zinc-500" />
                  {ev.venue}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Milestones & Trophies */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="size-4 text-zinc-300" />
            <h2 className="font-display text-base font-semibold text-white">
              Milestones ({unlockedBadges.length}/{ACHIEVEMENT_BADGES.length})
            </h2>
          </div>
          <Link
            to="/campus-life/play"
            className="text-xs font-medium text-zinc-400 hover:text-white"
          >
            Open Simulator →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {ACHIEVEMENT_BADGES.map((badge) => {
            const unlocked = unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-lg border p-3.5 text-xs ${
                  unlocked
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-border bg-zinc-950/40 opacity-65'
                }`}
              >
                <p className="flex items-center gap-1.5 font-semibold text-white">
                  {unlocked ? (
                    <Award className="size-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="size-3.5 text-zinc-500" />
                  )}
                  {badge.title}
                </p>
                <p className="mt-1 text-[11px] text-zinc-400">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
