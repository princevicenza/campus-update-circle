import { Link, createFileRoute } from '@tanstack/react-router';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Backpack,
  BookOpenCheck,
  Briefcase,
  Lock,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  BACKPACK_CATALOG,
  CAMPUS_HUSTLES,
  FLASH_QUIZZES,
  HONOR_HALLS,
  SEMESTER_WEEKS,
  SIMULATOR_ACTIONS,
} from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/play')({
  component: CampusLifePlayPage,
});

function CampusLifePlayPage() {
  const {
    week,
    cgpa,
    energy,
    coins,
    clout,
    feed,
    quizCorrect,
    backpack,
    avatar,
    activeDilemma,
    isSignedIn,
    syncStatus,
    runSimulatorAction,
    advanceWeek,
    triggerDilemma,
    resolveDilemma,
    runHustle,
    useBackpackItem,
    buyBackpackItem,
    recordQuizResult,
    resetSemester,
  } = useCampusLife();

  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHonour, setShowHonour] = useState(false);

  const weekInfo = SEMESTER_WEEKS[week - 1] ?? SEMESTER_WEEKS[0];
  const currentQuiz = FLASH_QUIZZES[quizIdx % FLASH_QUIZZES.length];

  function handleAction(actionId: string) {
    const res = runSimulatorAction(actionId);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  function handleNextWeek() {
    const res = advanceWeek();
    if (res.ok) toast.success(res.message);
    else toast.info(res.message);
  }

  function handleQuizAnswer(idx: number) {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    const correct = idx === currentQuiz.answerIndex;
    recordQuizResult(correct);
    if (correct) toast.success('Correct! +0.06 CGPA & +₦PC 150');
    else toast.error('Not quite—check the explanation below.');
  }

  const playerPoints = Math.round(cgpa * 250 + clout * 1.2 + week * 20);
  const honourStandings = [...HONOR_HALLS]
    .map((h) =>
      h.hall === avatar.hall
        ? { ...h, points: h.points + Math.round(playerPoints / 10), isYours: true }
        : { ...h, isYours: false },
    )
    .sort((a, b) => b.points - a.points);

  return (
    <div className="space-y-6">
      {/* Header & Week Progression */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <Play className="size-3.5" />
            Great Ife Simulator
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
            Week {week} of 12 · {weekInfo.phase}
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            {weekInfo.summary} ·{' '}
            {isSignedIn
              ? syncStatus === 'syncing'
                ? 'Syncing to account…'
                : 'Synced to My Campulse'
              : 'Sign in to sync across devices'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerDilemma()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/20"
          >
            <Zap className="size-3.5" />
            Campus Moment
          </button>
          <button
            type="button"
            onClick={() => setShowHonour((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/60 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-white/10"
          >
            <Trophy className="size-3.5" />
            Honour Roll
          </button>
          <button
            type="button"
            onClick={handleNextWeek}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:brightness-105"
          >
            Next week <ArrowRight className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              resetSemester();
              toast.success('Semester reset to Week 1.');
            }}
            title="Reset semester"
            className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Active Campus Dilemma Banner */}
      {activeDilemma && (
        <section className="rounded-2xl border-2 border-primary bg-gradient-to-r from-[#1f2238] to-[#111a2e] p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <AlertTriangle className="size-4" />
              Campus Dilemma · {activeDilemma.location}
            </span>
          </div>
          <h2 className="font-display text-lg font-extrabold text-white">
            {activeDilemma.title}
          </h2>
          <p className="text-xs leading-relaxed text-slate-200">{activeDilemma.prompt}</p>
          <div className="grid gap-3 sm:grid-cols-2 pt-1">
            {activeDilemma.choices.map((choice, idx) => (
              <button
                key={choice.label}
                type="button"
                onClick={() => {
                  const res = resolveDilemma(idx as 0 | 1);
                  if (res.ok) toast.success(res.message);
                  else toast.error(res.message);
                }}
                className="rounded-xl border border-white/15 bg-white/5 p-3 text-left transition hover:border-primary hover:bg-primary/15"
              >
                <p className="text-xs font-bold text-white">{choice.label}</p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {[
                    choice.cgpaDelta !== 0
                      ? `${choice.cgpaDelta > 0 ? '+' : ''}${choice.cgpaDelta} CGPA`
                      : null,
                    choice.energyDelta !== 0
                      ? `${choice.energyDelta > 0 ? '+' : ''}${choice.energyDelta}% Energy`
                      : null,
                    choice.coinsDelta !== 0
                      ? `${choice.coinsDelta > 0 ? '+' : '-'}₦PC ${Math.abs(choice.coinsDelta)}`
                      : null,
                    choice.cloutDelta !== 0
                      ? `${choice.cloutDelta > 0 ? '+' : ''}${choice.cloutDelta} Clout`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Live Gauges */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <span className="text-[11px] text-slate-400">CGPA</span>
          <p className="font-display text-xl font-extrabold text-white">
            {cgpa.toFixed(2)} / 5.00
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <span className="text-[11px] text-slate-400">Energy</span>
          <p className="font-display text-xl font-extrabold text-emerald-400">{energy}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <span className="text-[11px] text-slate-400">Campus Coins</span>
          <p className="font-display text-xl font-extrabold text-primary">
            ₦PC {coins.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <span className="text-[11px] text-slate-400">Clout</span>
          <p className="font-display text-xl font-extrabold text-amber-300">{clout}</p>
        </div>
      </div>

      {showHonour && (
        <section className="rounded-2xl border border-primary/40 bg-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="size-5 text-primary" />
              <h2 className="font-display text-lg font-bold text-white">
                Dean’s Honour Roll · Inter-Hall Standings
              </h2>
            </div>
            <span className="text-xs font-bold text-secondary">
              {avatar.name} ({avatar.hall}) · {playerPoints} pts
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-5">
            {honourStandings.map((h, i) => (
              <div
                key={h.hall}
                className={`rounded-xl border p-3 text-xs ${
                  h.isYours
                    ? 'border-primary bg-primary/15'
                    : 'border-border bg-background/60'
                }`}
              >
                <span className="text-[10px] font-bold text-primary">
                  #{i + 1} {h.isYours ? '· Your Hall' : ''}
                </span>
                <p className="mt-0.5 font-bold text-white">{h.hall}</p>
                <p className="text-slate-400">
                  Avg {h.avgCgpa.toFixed(2)} · {h.points} pts
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8 Action Cards */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">Weekly Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SIMULATOR_ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={() => handleAction(action.id)}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left transition hover:border-primary/60 hover:bg-card/80"
            >
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  {action.title}
                </h3>
                <p className="mt-1 text-xs text-slate-400">{action.subtitle}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                {action.cgpaDelta !== 0 && (
                  <span className="rounded bg-secondary/15 px-1.5 py-0.5 text-secondary">
                    {action.cgpaDelta > 0 ? `+${action.cgpaDelta}` : action.cgpaDelta} CGPA
                  </span>
                )}
                {action.energyDelta !== 0 && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">
                    {action.energyDelta > 0 ? `+${action.energyDelta}` : action.energyDelta}% Energy
                  </span>
                )}
                {action.coinsDelta !== 0 && (
                  <span className="rounded bg-primary/15 px-1.5 py-0.5 text-primary">
                    {action.coinsDelta > 0
                      ? `+₦PC ${action.coinsDelta}`
                      : `-₦PC ${Math.abs(action.coinsDelta)}`}
                  </span>
                )}
                {action.cloutDelta !== 0 && (
                  <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-amber-300">
                    {action.cloutDelta > 0 ? `+${action.cloutDelta}` : action.cloutDelta} Clout
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Campus Hustles & Backpack Supplies */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Briefcase className="size-4 text-primary" />
            <h2 className="font-display text-base font-bold text-white">
              Campus Hustles (Side Gigs)
            </h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {CAMPUS_HUSTLES.map((h) => {
              const unlocked = cgpa >= h.minCgpa && clout >= h.minClout;
              return (
                <div
                  key={h.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-background/50 p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-white">{h.title}</span>
                      {!unlocked && <Lock className="size-3.5 text-slate-400" />}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{h.description}</p>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <span className="text-[10px] font-bold text-primary">
                      +₦PC {h.coinsReward} · +{h.cloutReward} Clout
                    </span>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        const res = runHustle(h.id);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.message);
                      }}
                      className={
                        unlocked
                          ? 'rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground'
                          : 'cursor-not-allowed rounded-lg bg-slate-800 px-2 py-1 text-[10px] text-slate-500'
                      }
                    >
                      {unlocked ? `Work (-${h.energyCost}%)` : `${h.minCgpa} / ${h.minClout}c`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Backpack className="size-4 text-secondary" />
              <h2 className="font-display text-base font-bold text-white">
                My Backpack ({backpack.length}) &amp; Kiosk
              </h2>
            </div>
            <ShoppingBag className="size-4 text-primary" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {backpack.map((item, idx) => (
              <button
                key={`${item}-${idx}`}
                type="button"
                onClick={() => {
                  const res = useBackpackItem(idx);
                  if (res.ok) toast.success(res.message);
                  else toast.error(res.message);
                }}
                className="rounded-full border border-secondary/40 bg-secondary/15 px-3 py-1 text-[11px] font-bold text-secondary hover:bg-secondary/25"
              >
                {item} · Use
              </button>
            ))}
            {backpack.length === 0 && (
              <span className="text-xs text-slate-400">
                Backpack empty — buy snacks or past questions below.
              </span>
            )}
          </div>

          <div className="grid gap-2 pt-2 border-t border-border sm:grid-cols-2">
            {BACKPACK_CATALOG.map((spec) => (
              <button
                key={spec.name}
                type="button"
                onClick={() => {
                  const res = buyBackpackItem(spec.name);
                  if (res.ok) toast.success(res.message);
                  else toast.error(res.message);
                }}
                className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-3 py-2 text-left text-xs hover:border-primary/60"
              >
                <div>
                  <p className="font-bold text-white">{spec.name}</p>
                  <p className="text-[10px] text-slate-400">{spec.effectLabel}</p>
                </div>
                <span className="font-bold text-primary">₦PC {spec.price}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Lecturer Flash Quiz + Campus Feed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpenCheck className="size-4 text-secondary" />
              <h2 className="font-display text-base font-bold text-white">
                Lecturer Flash Quiz
              </h2>
            </div>
            <span className="text-xs font-semibold text-primary">
              {quizCorrect} answered right
            </span>
          </div>

          <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
            {currentQuiz.course}
          </p>
          <p className="text-sm font-semibold text-white">{currentQuiz.question}</p>

          <div className="space-y-2">
            {currentQuiz.options.map((opt, idx) => {
              const isChosen = selectedOption === idx;
              const isRight = idx === currentQuiz.answerIndex;
              let cls =
                'w-full rounded-xl border border-border bg-background/50 px-3.5 py-2 text-left text-xs font-semibold text-slate-200 hover:border-primary/60';
              if (selectedOption !== null) {
                if (isRight) {
                  cls =
                    'w-full rounded-xl border border-secondary bg-secondary/20 px-3.5 py-2 text-left text-xs font-bold text-secondary';
                } else if (isChosen) {
                  cls =
                    'w-full rounded-xl border border-red-500 bg-red-500/20 px-3.5 py-2 text-left text-xs font-bold text-red-300';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleQuizAnswer(idx)}
                  className={cls}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-background/60 p-3 text-xs text-slate-300">
              <span>{currentQuiz.explanation}</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedOption(null);
                  setQuizIdx((i) => i + 1);
                }}
                className="shrink-0 rounded-lg bg-primary px-3 py-1.5 font-bold text-primary-foreground"
              >
                Next quiz
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h2 className="font-display text-base font-bold text-white">Campus Feed</h2>
            </div>
            <Link
              to="/campus-life/games"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Play mini-games →
            </Link>
          </div>
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {feed.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-background/50 px-3 py-2 text-xs text-slate-300"
              >
                <span className="mr-2 font-bold text-primary">Wk {item.week}</span>
                {item.text}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
