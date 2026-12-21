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
  { to: '/campus-life', label: 'Home', exact: true },
  { to: '/campus-life/spots', label: 'Spots', exact: false },
  { to: '/campus-life/tdb', label: 'TDB', exact: false },
  { to: '/campus-life/events', label: 'Events', exact: false },
  { to: '/campus-life/campus', label: 'Walk', exact: false },
  { to: '/campus-life/play', label: 'Play', exact: false },
  { to: '/campus-life/games', label: 'Games', exact: false },
  { to: '/campus-life/governance', label: 'Desks', exact: false },
] as const;

const MOBILE_TABS = [
  { to: '/campus-life', label: 'Home', icon: Home, exact: true },
  { to: '/campus-life/spots', label: 'Spots', icon: UtensilsCrossed, exact: false },
  { to: '/campus-life/tdb', label: 'TDB', icon: MoonStar, exact: false },
  { to: '/campus-life/events', label: 'Events', icon: CalendarDays, exact: false },
  { to: '/campus-life/campus', label: 'Walk', icon: Footprints, exact: false },
  { to: '/campus-life/play', label: 'Play', icon: Play, exact: false },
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
    <div className="life-theme min-h-screen bg-background text-foreground pb-24 md:pb-14">
      {/* Top Utility Bar */}
      <div className="border-b border-border bg-[#070d18] text-xs text-slate-300">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="font-bold tracking-wider text-primary hover:underline"
            >
              MY CAMPULSE
            </Link>
            <span className="text-slate-600">·</span>
            <span className="hidden sm:inline text-slate-400">Campulse Life</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleAnthem}
              title={anthemPlaying ? 'Pause Great Ife Anthem' : 'Play Great Ife Anthem'}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                anthemPlaying
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-slate-300 hover:border-primary hover:text-primary'
              }`}
            >
              {anthemPlaying ? (
                <>
                  <Pause className="size-2.5 fill-current" /> Anthem
                </>
              ) : (
                <>
                  <Music className="size-2.5" /> Anthem
                </>
              )}
            </button>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="hidden sm:inline">Campus:</span>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value as CampusChoice)}
                aria-label="Select campus"
                className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-semibold text-foreground outline-none focus:border-primary"
              >
                {CAMPUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
              {level}L · Wk {week}/12 · ₦PC {coins} · {clout} Clout
            </span>
            <span
              title={
                isSignedIn
                  ? 'Progress synced to your My Campulse account'
                  : 'Sign in to My Campulse to sync across devices'
              }
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold text-slate-300"
            >
              {isSignedIn ? (
                <Cloud className="size-3 text-secondary" />
              ) : (
                <CloudOff className="size-3 text-slate-400" />
              )}
              {isSignedIn
                ? syncStatus === 'syncing'
                  ? 'Syncing…'
                  : 'Cloud synced'
                : 'Local save'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#0b1221]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Link to="/campus-life" className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Compass className="size-5" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Campulse <span className="text-primary">Life</span>
              </span>
            </Link>
            <Link
              to="/"
              className="hidden rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/15 sm:inline-flex"
            >
              ← My Campulse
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
                      ? 'rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-xs'
                      : 'rounded-full px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white'
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            to="/"
            className="inline-flex rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/85 sm:hidden"
          >
            ← Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Campulse Life mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-8 border-t border-border bg-[#0b1221]/95 px-1 py-1.5 backdrop-blur md:hidden"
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
                  ? 'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-bold text-primary'
                  : 'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium text-slate-400'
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
