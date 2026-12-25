import type { ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  CalendarDays,
  Cloud,
  CloudOff,
  Compass,
  Footprints,
  Gamepad2,
  Home,
  Landmark,
  MoonStar,
  Music,
  Pause,
  Play,
  UtensilsCrossed,
} from 'lucide-react';
import type { CampusChoice } from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

const DESKTOP_NAV = [
  { to: '/campus-life', label: 'Overview', exact: true },
  { to: '/campus-life/spots', label: 'Spots', exact: false },
  { to: '/campus-life/tdb', label: 'Study Hubs', exact: false },
  { to: '/campus-life/events', label: 'Events', exact: false },
  { to: '/campus-life/campus', label: '3D Campus', exact: false },
  { to: '/campus-life/play', label: 'Simulator', exact: false },
  { to: '/campus-life/games', label: 'Games', exact: false },
  { to: '/campus-life/governance', label: 'Governance', exact: false },
] as const;

const MOBILE_TABS = [
  { to: '/campus-life', label: 'Home', icon: Home, exact: true },
  { to: '/campus-life/spots', label: 'Spots', icon: UtensilsCrossed, exact: false },
  { to: '/campus-life/tdb', label: 'Study', icon: MoonStar, exact: false },
  { to: '/campus-life/events', label: 'Events', icon: CalendarDays, exact: false },
  { to: '/campus-life/campus', label: 'Campus', icon: Footprints, exact: false },
  { to: '/campus-life/play', label: 'Sim', icon: Play, exact: false },
  { to: '/campus-life/games', label: 'Games', icon: Gamepad2, exact: false },
  { to: '/campus-life/governance', label: 'Desks', icon: Landmark, exact: false },
] as const;

const CAMPUSES: CampusChoice[] = ['OAU · Ile-Ife', 'UI · Ibadan', 'UNILAG · Akoka'];

export function CampusLifeShell({ children }: { children: ReactNode }) {
  const {
    campus,
    setCampus,
    level,
    week,
    coins,
    clout,
    syncStatus,
    isSignedIn,
    anthemPlaying,
    toggleAnthem,
  } = useCampusLife();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  function isActive(to: string, exact: boolean) {
    if (exact) return pathname === to || pathname === `${to}/`;
    return pathname.startsWith(to);
  }

  return (
    <div className="life-theme min-h-screen bg-background text-foreground pb-24 md:pb-16">
      {/* Subtle Top Utility Strip */}
      <div className="border-b border-border bg-[#070709] text-xs text-zinc-400">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="font-semibold text-zinc-200 transition hover:text-white"
            >
              My Campulse
            </Link>
            <span className="text-zinc-700">/</span>
            <span className="hidden sm:inline text-zinc-400">Campus Life</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleAnthem}
              title={anthemPlaying ? 'Pause Great Ife Anthem' : 'Play Great Ife Anthem'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-medium transition ${
                anthemPlaying
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'border border-border bg-card text-zinc-300 hover:border-zinc-500 hover:text-white'
              }`}
            >
              {anthemPlaying ? (
                <>
                  <Pause className="size-3 fill-current" /> Anthem
                </>
              ) : (
                <>
                  <Music className="size-3" /> Anthem
                </>
              )}
            </button>

            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="hidden sm:inline">Campus:</span>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value as CampusChoice)}
                aria-label="Select campus"
                className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-zinc-200 outline-none focus:border-zinc-400"
              >
                {CAMPUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300 tabular-nums">
              {level}L · Wk {week}/12 · ₦PC {coins.toLocaleString()} · {clout} Clout
            </span>

            <span
              title={
                isSignedIn
                  ? 'Progress synced to your My Campulse account'
                  : 'Sign in to My Campulse to sync across devices'
              }
              className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400"
            >
              {isSignedIn ? (
                <Cloud className="size-3 text-emerald-400" />
              ) : (
                <CloudOff className="size-3 text-zinc-500" />
              )}
              {isSignedIn
                ? syncStatus === 'syncing'
                  ? 'Syncing'
                  : 'Synced'
                : 'Local'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#09090b]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3">
            <Link to="/campus-life" className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-zinc-900 text-white">
                <Compass className="size-4" />
              </span>
              <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                Campulse Life
              </span>
            </Link>
            <Link
              to="/"
              className="hidden rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-600 hover:text-white sm:inline-flex"
            >
              ← Back to feed
            </Link>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {DESKTOP_NAV.map((item) => {
              const active = isActive(item.to, item.exact);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    active
                      ? 'rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white'
                      : 'rounded-md px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200'
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            to="/"
            className="inline-flex rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-zinc-300 sm:hidden"
          >
            ← Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Campulse Life mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-8 border-t border-border bg-[#09090b]/95 px-1 py-1.5 backdrop-blur md:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const active = isActive(item.to, item.exact);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={
                active
                  ? 'flex flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-semibold text-white'
                  : 'flex flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-medium text-zinc-500'
              }
            >
              <Icon className="size-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
