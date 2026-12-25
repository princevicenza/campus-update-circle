import { createFileRoute } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Footprints,
  MapPin,
  UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { StudentCharacter } from '@/components/campus-life/StudentCharacter';
import { ThreeCampusWalk } from '@/components/campus-life/ThreeCampusWalk';
import { CAMPUS_LANDMARKS } from '@/lib/campus-life/data';
import { useCampusLife, type StudentAvatar } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/campus')({
  component: CampusLifeWalkPage,
});

const SKIN_TONES = [
  { label: 'Espresso', value: '#5c3317' },
  { label: 'Bronze', value: '#8d5524' },
  { label: 'Caramel', value: '#c68642' },
  { label: 'Sand', value: '#e0ac69' },
];

const OUTFITS: StudentAvatar['outfit'][] = [
  'Dept polo',
  'Ankara native',
  'Lab coat',
  'Union blazer',
];

const HEADWEARS: StudentAvatar['headwear'][] = [
  'Low-cut',
  'Dreads',
  'Hijab',
  'Beret',
];

function CampusLifeWalkPage() {
  const {
    playerPos,
    movePlayer,
    visitLandmark,
    backpack,
    useBackpackItem,
    activeErrand,
    acceptRandomErrand,
    takeKoropeTo,
    avatar,
    updateAvatar,
  } = useCampusLife();
  const [mapMode, setMapMode] = useState<'campus' | 'osm'>('campus');
  const [koropeOpen, setKoropeOpen] = useState(false);

  // Find nearest landmark within 12 units
  const nearby = CAMPUS_LANDMARKS.reduce<{
    landmark: (typeof CAMPUS_LANDMARKS)[number] | null;
    dist: number;
  }>(
    (best, lm) => {
      const d = Math.hypot(lm.x - playerPos.x, lm.y - playerPos.y);
      return d < best.dist ? { landmark: lm, dist: d } : best;
    },
    { landmark: null, dist: Infinity },
  );

  const activeLandmark = nearby.dist <= 14 ? nearby.landmark : null;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        movePlayer(0, -5);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        movePlayer(0, 5);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        movePlayer(-5, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        movePlayer(5, 0);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movePlayer]);

  function handleVisit(id: string) {
    const res = visitLandmark(id);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <Footprints className="size-3.5" />
            Walk Great Ife
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Explore the OAU Campus
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Move around Great Ife, visit 12 landmarks, buy snacks into your backpack, and customize your student.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMapMode('campus')}
            className={
              mapMode === 'campus'
                ? 'rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground'
                : 'rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-slate-300'
            }
          >
            3D Walk
          </button>
          <button
            type="button"
            onClick={() => setMapMode('osm')}
            className={
              mapMode === 'osm'
                ? 'rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground'
                : 'rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-slate-300'
            }
          >
            Real Map (Ile-Ife)
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left: Campus Map + Landmarks */}
        <div className="space-y-4">
          {mapMode === 'campus' ? (
            <div className="relative">
              <ThreeCampusWalk
                playerPos={playerPos}
                avatar={avatar}
                activeLandmark={activeLandmark}
                errandTargetId={activeErrand?.targetLandmarkId}
                onMoveTo={(nx, ny) => movePlayer(nx - playerPos.x, ny - playerPos.y)}
                onVisitLandmark={handleVisit}
                onTalkNpc={() => {
                  const res = acceptRandomErrand();
                  if (res.ok) toast.success(res.message);
                  else toast.info(res.message);
                }}
                onHailKorope={() => setKoropeOpen((v) => !v)}
              />

              <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/10 bg-[#0b1221]/80 px-2.5 py-1 text-[10px] font-semibold text-slate-200 backdrop-blur">
                Click map to walk · Click students for errands · Click yellow korope to ride
              </div>

              {activeErrand && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-secondary/50 bg-secondary/15 px-3.5 py-2 text-xs">
                  <span className="font-semibold text-white">
                    Active Errand ({activeErrand.npcName}): Deliver to{' '}
                    <strong className="text-secondary">{activeErrand.targetLabel}</strong> for +₦PC{' '}
                    {activeErrand.rewardCoins}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleVisit(activeErrand.targetLandmarkId)}
                    className="rounded-lg bg-secondary px-2.5 py-1 font-bold text-secondary-foreground"
                  >
                    Walk to {activeErrand.targetLabel}
                  </button>
                </div>
              )}

              {koropeOpen && (
                <div className="mt-3 rounded-xl border border-primary/50 bg-card p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-primary">
                      Korope Express (₦PC 100 flat fare) — Where to?
                    </span>
                    <button
                      type="button"
                      onClick={() => setKoropeOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMPUS_LANDMARKS.map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => {
                          const res = takeKoropeTo(lm.id);
                          setKoropeOpen(false);
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.message);
                        }}
                        className="rounded-lg border border-border bg-background/60 px-2.5 py-1 font-semibold text-slate-200 hover:border-primary hover:text-primary"
                      >
                        {lm.shortName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Directional Controls */}
              <div className="absolute bottom-3 right-3 grid grid-cols-3 gap-1 rounded-xl border border-border bg-[#0b1221]/90 p-1.5 backdrop-blur">
                <div />
                <button
                  type="button"
                  onClick={() => movePlayer(0, -6)}
                  aria-label="Move north"
                  className="flex size-8 items-center justify-center rounded-lg bg-card text-white hover:bg-primary hover:text-primary-foreground"
                >
                  <ArrowUp className="size-4" />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => movePlayer(-6, 0)}
                  aria-label="Move west"
                  className="flex size-8 items-center justify-center rounded-lg bg-card text-white hover:bg-primary hover:text-primary-foreground"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => movePlayer(0, 6)}
                  aria-label="Move south"
                  className="flex size-8 items-center justify-center rounded-lg bg-card text-white hover:bg-primary hover:text-primary-foreground"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => movePlayer(6, 0)}
                  aria-label="Move east"
                  className="flex size-8 items-center justify-center rounded-lg bg-card text-white hover:bg-primary hover:text-primary-foreground"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <iframe
                title="OAU Ile-Ife OpenStreetMap"
                className="h-96 w-full border-0"
                loading="lazy"
                src="https://www.openstreetmap.org/export/embed.html?bbox=4.505%2C7.498%2C4.540%2C7.530&layer=mapnik&marker=7.5177%2C4.5263"
              />
            </div>
          )}

          {/* Landmarks Grid */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-display text-sm font-bold text-white">
              12 Great Ife Landmarks (click to fast-travel)
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CAMPUS_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleVisit(lm.id)}
                  className="flex items-center gap-2 rounded-xl border border-border bg-background/50 px-3 py-2 text-left text-xs font-semibold text-slate-200 transition hover:border-primary/60 hover:text-primary"
                >
                  <MapPin className="size-3.5 shrink-0 text-secondary" />
                  <span className="truncate">{lm.shortName}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar: On the road, Backpack, My Student */}
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-display text-sm font-bold text-primary">On the road</h2>
            {activeLandmark ? (
              <div className="mt-2 space-y-2">
                <p className="text-sm font-bold text-white">{activeLandmark.name}</p>
                <p className="text-xs text-slate-300">{activeLandmark.description}</p>
                {activeLandmark.actionLabel && (
                  <button
                    type="button"
                    onClick={() => handleVisit(activeLandmark.id)}
                    className="w-full rounded-xl bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground hover:brightness-105"
                  >
                    {activeLandmark.actionLabel}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Use the directional pad or click any landmark to walk up and interact.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              <Backpack className="size-4 text-primary" />
              <h2 className="font-display text-sm font-bold text-white">
                My backpack ({backpack.length})
              </h2>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {backpack.map((item, idx) => (
                <button
                  key={`${item}-${idx}`}
                  type="button"
                  onClick={() => {
                    const res = useBackpackItem(idx);
                    if (res.ok) toast.success(res.message);
                    else toast.info(res.message);
                  }}
                  title="Click to use item"
                  className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-primary hover:text-primary"
                >
                  {item} · Use
                </button>
              ))}
              {backpack.length === 0 && (
                <span className="text-xs text-slate-400">
                  Empty — visit SUB or New Buka to stock up!
                </span>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-3">
              <StudentCharacter avatar={avatar} size={56} />
              <div>
                <div className="flex items-center gap-1.5">
                  <UserRound className="size-3.5 text-secondary" />
                  <h2 className="font-display text-sm font-bold text-white">My student</h2>
                </div>
                <p className="text-[11px] text-slate-400">
                  Live preview of your 3D campus runner
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block">
                <span className="text-slate-400">Name</span>
                <input
                  type="text"
                  value={avatar.name}
                  onChange={(e) => updateAvatar({ name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-white outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="text-slate-400">Department</span>
                <input
                  type="text"
                  value={avatar.department}
                  onChange={(e) => updateAvatar({ department: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-white outline-none focus:border-primary"
                />
              </label>
            </div>

            <div>
              <span className="text-[11px] text-slate-400">Skin tone</span>
              <div className="mt-1.5 flex gap-2">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone.value}
                    type="button"
                    aria-label={tone.label}
                    onClick={() => updateAvatar({ skinTone: tone.value })}
                    style={{ backgroundColor: tone.value }}
                    className={`size-7 rounded-full border-2 ${
                      avatar.skinTone === tone.value ? 'border-primary' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] text-slate-400">Outfit</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {OUTFITS.map((outfit) => (
                  <button
                    key={outfit}
                    type="button"
                    onClick={() => updateAvatar({ outfit })}
                    className={
                      avatar.outfit === outfit
                        ? 'rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground'
                        : 'rounded-lg border border-border px-2.5 py-1 text-[11px] text-slate-300'
                    }
                  >
                    {outfit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] text-slate-400">Headwear / Hair</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {HEADWEARS.map((hw) => (
                  <button
                    key={hw}
                    type="button"
                    onClick={() => updateAvatar({ headwear: hw })}
                    className={
                      avatar.headwear === hw
                        ? 'rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground'
                        : 'rounded-lg border border-border px-2.5 py-1 text-[11px] text-slate-300'
                    }
                  >
                    {hw}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
