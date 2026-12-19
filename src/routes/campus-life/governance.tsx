import { createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, Landmark, Lock, ScrollText, Vote } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  GOVERNANCE_DESKS,
  SUG_CANDIDATES,
  type CareerTrack,
  type GovernanceGroup,
} from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/governance')({
  component: CampusLifeGovernancePage,
});

const GROUPS: GovernanceGroup[] = [
  'All',
  'Faculties',
  'Halls',
  'Press & Judiciary',
  'SUG & SRC',
  'Staff Unions',
  'Security & Works',
  'University Admin',
  'Council & Principal Officers',
];

const TRACKS: CareerTrack[] = [
  'All',
  'Student Unionist',
  'Hall Leader',
  'Academic & Administration',
  'Staff Unionist',
  'Security & Services',
];

const HALLS = [
  'Awolowo Hall',
  'Fajuyi Hall',
  'Moremi Hall',
  'Mozambique Hall',
  'Angola Hall',
  'ETF / Off-Campus',
];

function CampusLifeGovernancePage() {
  const { clout, activeDeskId, sugVote, claimDesk, castSugVote } = useCampusLife();
  const [group, setGroup] = useState<GovernanceGroup>('All');
  const [track, setTrack] = useState<CareerTrack>('All');
  const [selectedHall, setSelectedHall] = useState(HALLS[0]);

  const filtered = GOVERNANCE_DESKS.filter((d) => {
    if (group !== 'All' && d.group !== group) return false;
    if (track !== 'All' && d.track !== track) return false;
    return true;
  });

  const activeDesk =
    GOVERNANCE_DESKS.find((d) => d.id === activeDeskId) ?? GOVERNANCE_DESKS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <Landmark className="size-3.5" />
            Governance Desks
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Climb the Great Ife leadership ladder
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Current office: <strong className="text-primary">{activeDesk.title}</strong> ·{' '}
            Your Clout: <strong className="text-white">{clout}</strong>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase text-slate-400">Group:</span>
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={
                group === g
                  ? 'rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground'
                  : 'rounded-full border border-border px-3 py-1 text-[11px] text-slate-300 hover:bg-white/10'
              }
            >
              {g}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="mr-1 text-[11px] font-bold uppercase text-slate-400">Track:</span>
          {TRACKS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrack(t)}
              className={
                track === t
                  ? 'rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-secondary-foreground'
                  : 'rounded-full border border-border px-3 py-1 text-[11px] text-slate-300 hover:bg-white/10'
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Desks Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((desk) => {
          const unlocked = clout >= desk.cloutRequired;
          const isCurrent = activeDeskId === desk.id;

          return (
            <article
              key={desk.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                isCurrent
                  ? 'border-primary bg-primary/10'
                  : unlocked
                    ? 'border-border bg-card'
                    : 'border-border bg-card/60 opacity-85'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-secondary">{desk.group}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                      unlocked
                        ? 'bg-secondary/15 text-secondary'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {unlocked ? (
                      <CheckCircle2 className="size-3" />
                    ) : (
                      <Lock className="size-3" />
                    )}
                    {desk.cloutRequired} Clout
                  </span>
                </div>
                <h2 className="mt-2 font-display text-base font-bold text-white">
                  {desk.title}
                </h2>
                <p className="mt-1 text-xs text-slate-300">{desk.mandate}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="text-slate-400">
                  Allowance: <strong className="text-primary">₦PC {desk.stipendCoins}</strong>
                </span>
                <button
                  type="button"
                  disabled={!unlocked || isCurrent}
                  onClick={() => {
                    const res = claimDesk(desk.id);
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  }}
                  className={
                    isCurrent
                      ? 'rounded-lg bg-primary/20 px-3 py-1 font-bold text-primary'
                      : unlocked
                        ? 'rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground hover:brightness-105'
                        : 'cursor-not-allowed rounded-lg bg-slate-800 px-3 py-1 font-semibold text-slate-500'
                  }
                >
                  {isCurrent ? 'Active' : unlocked ? 'Assume office' : 'Locked'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* SUG Presidential Ballot & Official Gazette */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Vote className="size-4 text-primary" />
              <h2 className="font-display text-lg font-bold text-white">
                SUG Presidential Ballot
              </h2>
            </div>
            <select
              value={selectedHall}
              onChange={(e) => setSelectedHall(e.target.value)}
              aria-label="Select voting hall"
              className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-white"
            >
              {HALLS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {SUG_CANDIDATES.map((cand) => {
              const votedFor = sugVote?.candidateId === cand.id;
              return (
                <div
                  key={cand.id}
                  className={`rounded-xl border p-3.5 ${
                    votedFor
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-background/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        {cand.name}
                      </p>
                      <p className="text-[11px] text-secondary">
                        {cand.hall} · Faculty of {cand.faculty}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        castSugVote(cand.id, selectedHall);
                        toast.success(`Vote recorded for ${cand.name}!`);
                      }}
                      className={
                        votedFor
                          ? 'rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground'
                          : 'rounded-lg border border-primary/50 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground'
                      }
                    >
                      {votedFor ? 'Voted ✓' : 'Cast Ballot'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-amber-200">
                    “{cand.slogan}”
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{cand.manifesto}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ScrollText className="size-4 text-secondary" />
            <h2 className="font-display text-lg font-bold text-white">
              Official Gazette
            </h2>
          </div>
          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="rounded-xl border border-border bg-background/50 p-3">
              <span className="text-[10px] font-bold uppercase text-primary">
                Senate Bulletin
              </span>
              <p className="mt-1 font-semibold text-white">
                TDB Reading Rooms Extended Till 6:00 AM
              </p>
              <p className="mt-0.5 text-slate-400">
                ETF Lecture Theatre 1 and Technology Annex inverter banks are scheduled for full-night operation.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/50 p-3">
              <span className="text-[10px] font-bold uppercase text-secondary">
                SUG Electoral Commission
              </span>
              <p className="mt-1 font-semibold text-white">
                Ballots Open Across All Halls of Residence
              </p>
              <p className="mt-0.5 text-slate-400">
                Cast your vote in the SUG Presidential Ballot to earn +12 Clout toward higher campus desks.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
