import { createFileRoute } from '@tanstack/react-router';
import { Gamepad2, RotateCcw, Trophy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/games')({
  component: CampusLifeGamesPage,
});

type GameTab = 'Arcade' | 'Sports' | 'Hostel Games';

/* ---------- Playable Campus 2048 ---------- */
function create2048Board() {
  const board = Array(16).fill(0) as number[];
  const i1 = Math.floor(Math.random() * 16);
  let i2 = Math.floor(Math.random() * 16);
  while (i2 === i1) i2 = Math.floor(Math.random() * 16);
  board[i1] = 2;
  board[i2] = Math.random() < 0.8 ? 2 : 4;
  return board;
}

function slideRow(row: number[]): { next: number[]; gained: number } {
  const filtered = row.filter((n) => n !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const val = filtered[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(filtered[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { next: merged, gained };
}

function Campus2048({
  onScoreMilestone,
}: {
  onScoreMilestone: (score: number) => void;
}) {
  const [board, setBoard] = useState<number[]>(() => create2048Board());
  const [score, setScore] = useState(0);
  const [rewarded, setRewarded] = useState(false);

  function move(dir: 'left' | 'right' | 'up' | 'down') {
    const next = [...board];
    let gainedTotal = 0;

    for (let i = 0; i < 4; i++) {
      const indices =
        dir === 'left' || dir === 'right'
          ? [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3]
          : [i, i + 4, i + 8, i + 12];
      if (dir === 'right' || dir === 'down') indices.reverse();

      const row = indices.map((idx) => next[idx]);
      const { next: slid, gained } = slideRow(row);
      gainedTotal += gained;
      indices.forEach((idx, pos) => {
        next[idx] = slid[pos];
      });
    }

    const changed = next.some((v, idx) => v !== board[idx]);
    if (!changed) return;

    const empties = next
      .map((v, idx) => (v === 0 ? idx : -1))
      .filter((idx) => idx !== -1);
    if (empties.length > 0) {
      const pick = empties[Math.floor(Math.random() * empties.length)];
      next[pick] = Math.random() < 0.85 ? 2 : 4;
    }

    const newScore = score + gainedTotal;
    setBoard(next);
    setScore(newScore);

    if (!rewarded && newScore >= 120) {
      setRewarded(true);
      onScoreMilestone(newScore);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Campus 2048</h3>
          <p className="text-xs text-slate-400">
            Merge tiles to reach 120+ pts for +₦PC 200 &amp; +6 Clout
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
            Score: {score}
          </span>
          <button
            type="button"
            onClick={() => {
              setBoard(create2048Board());
              setScore(0);
              setRewarded(false);
            }}
            className="rounded-lg border border-border p-1.5 text-slate-300 hover:bg-white/10"
            aria-label="Reset 2048"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-xs grid-cols-4 gap-2 rounded-xl bg-[#0b1221] p-2.5">
        {board.map((val, idx) => (
          <div
            key={idx}
            className={`flex h-14 items-center justify-center rounded-lg font-display text-base font-extrabold ${
              val === 0
                ? 'bg-slate-800/60 text-transparent'
                : val >= 64
                  ? 'bg-primary text-primary-foreground'
                  : val >= 16
                    ? 'bg-secondary text-secondary-foreground'
                    : 'bg-slate-700 text-white'
            }`}
          >
            {val || '0'}
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-2">
        {(['left', 'up', 'down', 'right'] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => move(dir)}
            className="rounded-xl border border-border bg-background px-3.5 py-1.5 text-xs font-bold uppercase text-white hover:border-primary hover:text-primary"
          >
            {dir}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Playable Dean's Cup Penalty Shootout ---------- */
function PenaltyShootout({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola', 'ETF'];
  const [hall, setHall] = useState(halls[0]);
  const [kicks, setKicks] = useState(0);
  const [goals, setGoals] = useState(0);
  const [aiGoals, setAiGoals] = useState(0);
  const [lastPlay, setLastPlay] = useState('Pick a corner to kick!');

  function kick(spot: 'Left' | 'Center' | 'Right') {
    if (kicks >= 5) return;
    const spots = ['Left', 'Center', 'Right'] as const;
    const keeper = spots[Math.floor(Math.random() * 3)];
    const scored = spot !== keeper;
    const aiScored = Math.random() < 0.55;

    const nextKicks = kicks + 1;
    const nextGoals = goals + (scored ? 1 : 0);
    const nextAi = aiGoals + (aiScored ? 1 : 0);

    setKicks(nextKicks);
    setGoals(nextGoals);
    setAiGoals(nextAi);
    setLastPlay(
      scored
        ? `GOAL! You placed it ${spot} (keeper went ${keeper}).`
        : `SAVED! Keeper guessed ${keeper}.`,
    );

    if (nextKicks === 5 && nextGoals > nextAi) {
      onWin();
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Dean’s Cup Penalty Shootout
          </h3>
          <p className="text-xs text-slate-400">
            5-kick shootout at OAU Sports Complex
          </p>
        </div>
        <select
          value={hall}
          onChange={(e) => setHall(e.target.value)}
          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-white"
        >
          {halls.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-3 text-sm font-bold">
        <span className="text-secondary">
          {hall}: {goals}
        </span>
        <span className="text-xs text-slate-400">Kick {kicks}/5</span>
        <span className="text-primary">Rivals: {aiGoals}</span>
      </div>

      <p className="text-center text-xs font-semibold text-slate-200">{lastPlay}</p>

      {kicks < 5 ? (
        <div className="grid grid-cols-3 gap-2">
          {(['Left', 'Center', 'Right'] as const).map((spot) => (
            <button
              key={spot}
              type="button"
              onClick={() => kick(spot)}
              className="rounded-xl bg-secondary py-2.5 text-xs font-bold text-secondary-foreground hover:brightness-105"
            >
              Shoot {spot}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs">
          <span className="font-bold text-white">
            {goals > aiGoals
              ? 'You won the Dean’s Cup shootout!'
              : goals === aiGoals
                ? 'Draw after 5 kicks!'
                : 'Rivals took this round.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setKicks(0);
              setGoals(0);
              setAiGoals(0);
              setLastPlay('New shootout ready!');
            }}
            className="rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground"
          >
            Play again
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Playable Whot! Quick Round ---------- */
function WhotQuickGame({ onWin }: { onWin: () => void }) {
  const suits = ['Circle', 'Triangle', 'Cross', 'Star'] as const;
  const [topCard, setTopCard] = useState({ suit: 'Circle', num: 7 });
  const [hand, setHand] = useState([
    { suit: 'Circle', num: 4 },
    { suit: 'Star', num: 7 },
    { suit: 'Triangle', num: 2 },
    { suit: 'Cross', num: 11 },
  ]);
  const [status, setStatus] = useState('Match suit or number to empty your hand!');

  function playCard(idx: number) {
    const card = hand[idx];
    if (card.suit !== topCard.suit && card.num !== topCard.num) {
      setStatus(`Cannot play ${card.suit} ${card.num} on ${topCard.suit} ${topCard.num}!`);
      return;
    }
    const nextHand = hand.filter((_, i) => i !== idx);
    setTopCard(card);
    setHand(nextHand);
    if (nextHand.length === 0) {
      setStatus('CHECK UP! You won the Whot! round!');
      onWin();
    } else {
      setStatus(`Played ${card.suit} ${card.num}. ${nextHand.length} card(s) left.`);
    }
  }

  function drawCard() {
    const suit = suits[Math.floor(Math.random() * suits.length)];
    const num = [1, 2, 3, 4, 5, 7, 10, 11, 14][Math.floor(Math.random() * 9)];
    setHand((h) => [...h, { suit, num }]);
    setStatus(`Drew ${suit} ${num} from market.`);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Whot! (Hostel Edition)</h3>
          <p className="text-xs text-slate-400">{status}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTopCard({ suit: 'Circle', num: 7 });
            setHand([
              { suit: 'Circle', num: 4 },
              { suit: 'Star', num: 7 },
              { suit: 'Triangle', num: 2 },
              { suit: 'Cross', num: 11 },
            ]);
            setStatus('Fresh Whot! hand dealt.');
          }}
          className="rounded-lg border border-border px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
        >
          Redeal
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="rounded-xl border-2 border-primary bg-primary/15 px-4 py-3 text-center">
          <span className="text-[10px] uppercase text-primary">Call Card</span>
          <p className="font-display text-sm font-extrabold text-white">
            {topCard.suit} {topCard.num}
          </p>
        </div>
        <button
          type="button"
          onClick={drawCard}
          className="rounded-xl border border-border bg-background px-3.5 py-3 text-xs font-bold text-slate-200 hover:border-primary"
        >
          Go Market (Draw)
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {hand.map((card, i) => (
          <button
            key={`${card.suit}-${card.num}-${i}`}
            type="button"
            onClick={() => playCard(i)}
            className="rounded-xl border border-white/15 bg-[#1a2744] px-3 py-2 text-xs font-bold text-white hover:border-primary hover:text-primary"
          >
            {card.suit} {card.num}
          </button>
        ))}
      </div>
    </div>
  );
}

function CampusLifeGamesPage() {
  const [tab, setTab] = useState<GameTab>('Arcade');
  const { best2048, penaltyWins, recordGameWin } = useCampusLife();

  const tabs: GameTab[] = ['Arcade', 'Sports', 'Hostel Games'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <Gamepad2 className="size-3.5" />
            Games Hub
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Play on campus
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Best 2048: {best2048} · Shootout wins: {penaltyWins}
          </p>
        </div>

        <div className="flex gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={
                tab === t
                  ? 'rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground'
                  : 'rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10'
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Arcade' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Campus2048
            onScoreMilestone={(s) => {
              recordGameWin('2048', s);
              toast.success('2048 milestone! +₦PC 200 & +6 Clout');
            }}
          />
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Trophy className="size-4" />
              <h3 className="font-display text-lg font-bold text-white">
                More Arcade Titles
              </h3>
            </div>
            <div className="grid gap-2.5">
              {['Clumsy Bird (Moremi Fly)', 'Dino Run (Shuttle Dodge)', 'Hextris'].map(
                (title) => (
                  <div
                    key={title}
                    className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-white">{title}</span>
                    <button
                      type="button"
                      onClick={() => {
                        recordGameWin('2048', 100);
                        toast.success(`Played ${title}! +₦PC 200`);
                      }}
                      className="rounded-lg bg-secondary/20 px-2.5 py-1 font-bold text-secondary hover:bg-secondary/30"
                    >
                      Quick Play
                    </button>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'Sports' && (
        <div className="grid gap-6 md:grid-cols-2">
          <PenaltyShootout
            onWin={() => {
              recordGameWin('penalty');
              toast.success('Penalty Shootout won! +₦PC 200 & +6 Clout');
            }}
          />
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-white">
              Inter-Hall Table Tennis
            </h3>
            <p className="text-xs text-slate-300">
              Challenge Fajuyi, Awo, or Sports Complex tables to a fast 11-point set.
            </p>
            <button
              type="button"
              onClick={() => {
                recordGameWin('tennis');
                toast.success('Won 11–7 at Fajuyi Common Room! +₦PC 200 & +6 Clout');
              }}
              className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:brightness-105"
            >
              Start Table Tennis Match
            </button>
          </div>
        </div>
      )}

      {tab === 'Hostel Games' && (
        <div className="grid gap-6 md:grid-cols-2">
          <WhotQuickGame
            onWin={() => {
              recordGameWin('hostel');
              toast.success('Whot! victory! +₦PC 200 & +6 Clout');
            }}
          />
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-white">
              Ayò Olọ́pọ́n &amp; Hostel Classics
            </h3>
            <p className="text-xs text-slate-300">
              Traditional strategy &amp; hostel favorites. Practice a quick match against the campus AI.
            </p>
            <div className="grid gap-2">
              {['Ayò Olọ́pọ́n (Medium AI)', 'Hostel Chess Blitz', 'Nigerian Draft'].map(
                (game) => (
                  <div
                    key={game}
                    className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-white">{game}</span>
                    <button
                      type="button"
                      onClick={() => {
                        recordGameWin('hostel');
                        toast.success(`Won ${game}! +₦PC 200 & +6 Clout`);
                      }}
                      className="rounded-lg bg-primary px-2.5 py-1 font-bold text-primary-foreground"
                    >
                      Play
                    </button>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
