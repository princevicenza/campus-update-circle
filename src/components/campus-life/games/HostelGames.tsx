import { Circle, Cross, RotateCcw, Star, Triangle } from 'lucide-react';
import { useState } from 'react';

/* ---------- 1. Visual Whot! vs AI ---------- */
type WhotSuit = 'Circle' | 'Triangle' | 'Cross' | 'Star';
interface WhotCard {
  suit: WhotSuit;
  num: number;
}

const SUITS: WhotSuit[] = ['Circle', 'Triangle', 'Cross', 'Star'];
const NUMS = [1, 2, 3, 4, 5, 7, 10, 11, 14];

function randomCard(): WhotCard {
  return {
    suit: SUITS[Math.floor(Math.random() * SUITS.length)],
    num: NUMS[Math.floor(Math.random() * NUMS.length)],
  };
}

function SuitIcon({ suit, className = 'size-4' }: { suit: WhotSuit; className?: string }) {
  if (suit === 'Circle') return <Circle className={`${className} fill-current text-rose-400`} />;
  if (suit === 'Triangle')
    return <Triangle className={`${className} fill-current text-emerald-400`} />;
  if (suit === 'Cross') return <Cross className={`${className} fill-current text-sky-400`} />;
  return <Star className={`${className} fill-current text-amber-400`} />;
}

export function WhotVisualGame({ onWin }: { onWin: () => void }) {
  const [topCard, setTopCard] = useState<WhotCard>({ suit: 'Circle', num: 7 });
  const [hand, setHand] = useState<WhotCard[]>([
    { suit: 'Circle', num: 4 },
    { suit: 'Star', num: 7 },
    { suit: 'Triangle', num: 2 },
    { suit: 'Cross', num: 11 },
    { suit: 'Circle', num: 10 },
  ]);
  const [aiCount, setAiCount] = useState(5);
  const [status, setStatus] = useState('Your turn! Match suit or number.');
  const [over, setOver] = useState(false);

  function aiTurn(currentTop: WhotCard, currentAi: number) {
    // AI has ~65% chance of holding a playable card
    if (Math.random() < 0.68) {
      const aiPlay: WhotCard =
        Math.random() < 0.5
          ? { suit: currentTop.suit, num: NUMS[Math.floor(Math.random() * NUMS.length)] }
          : { suit: SUITS[Math.floor(Math.random() * SUITS.length)], num: currentTop.num };
      const nextAi = currentAi - 1;
      setTopCard(aiPlay);
      setAiCount(nextAi);
      if (nextAi <= 0) {
        setOver(true);
        setStatus('CHECK UP! Roommate AI emptied their hand first.');
      } else {
        setStatus(`Roommate played ${aiPlay.suit} ${aiPlay.num} (${nextAi} left). Your turn!`);
      }
    } else {
      setAiCount(currentAi + 1);
      setStatus(`Roommate went to Market (${currentAi + 1} cards). Your turn!`);
    }
  }

  function playCard(idx: number) {
    if (over) return;
    const card = hand[idx];
    if (card.suit !== topCard.suit && card.num !== topCard.num) {
      setStatus(`Can't play ${card.suit} ${card.num} on ${topCard.suit} ${topCard.num}!`);
      return;
    }
    const nextHand = hand.filter((_, i) => i !== idx);
    setTopCard(card);
    setHand(nextHand);
    if (nextHand.length === 0) {
      setOver(true);
      setStatus('CHECK UP! You won the Whot! match!');
      onWin();
      return;
    }
    aiTurn(card, aiCount);
  }

  function drawCard() {
    if (over) return;
    const drawn = randomCard();
    const nextHand = [...hand, drawn];
    setHand(nextHand);
    setStatus(`Drew ${drawn.suit} ${drawn.num}.`);
    aiTurn(topCard, aiCount);
  }

  function reset() {
    setTopCard({ suit: 'Circle', num: 7 });
    setHand([
      { suit: 'Circle', num: 4 },
      { suit: 'Star', num: 7 },
      { suit: 'Triangle', num: 2 },
      { suit: 'Cross', num: 11 },
      { suit: 'Circle', num: 10 },
    ]);
    setAiCount(5);
    setOver(false);
    setStatus('Fresh Whot! hand dealt. Your turn!');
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
          onClick={reset}
          className="rounded-lg border border-border p-1.5 text-slate-300 hover:bg-white/10"
          aria-label="Redeal Whot"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0b1221] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-24 w-16 flex-col items-center justify-between rounded-xl border-2 border-primary bg-[#172544] p-2 shadow-md">
            <span className="self-start text-xs font-extrabold text-white">{topCard.num}</span>
            <SuitIcon suit={topCard.suit} className="size-6" />
            <span className="self-end text-xs font-extrabold text-white">{topCard.num}</span>
          </div>
          <button
            type="button"
            onClick={drawCard}
            disabled={over}
            className="flex h-24 w-16 flex-col items-center justify-center rounded-xl border border-dashed border-slate-500 bg-slate-800/60 p-2 text-center text-[10px] font-bold text-slate-200 hover:border-primary hover:text-primary"
          >
            <span>Go</span>
            <span>Market</span>
          </button>
        </div>

        <div className="text-right text-xs">
          <span className="text-slate-400">Roommate AI</span>
          <p className="font-display text-lg font-extrabold text-primary">{aiCount} cards</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {hand.map((card, i) => {
          const playable = card.suit === topCard.suit || card.num === topCard.num;
          return (
            <button
              key={`${card.suit}-${card.num}-${i}`}
              type="button"
              disabled={over}
              onClick={() => playCard(i)}
              className={`flex h-20 w-14 flex-col items-center justify-between rounded-xl border p-1.5 transition ${
                playable
                  ? 'border-secondary bg-[#18294a] hover:-translate-y-1 hover:border-primary'
                  : 'border-white/10 bg-[#101a2f] opacity-70'
              }`}
            >
              <span className="self-start text-[11px] font-extrabold text-white">
                {card.num}
              </span>
              <SuitIcon suit={card.suit} className="size-5" />
              <span className="self-end text-[11px] font-extrabold text-white">
                {card.num}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 2. Real 12-Pit Ayò Olọ́pọ́n ---------- */
// Pits 0..5 = Player (bottom row left->right), Pits 6..11 = AI (top row right->left)
export function AyoOloponGame({ onWin }: { onWin: () => void }) {
  const [pits, setPits] = useState<number[]>(() => Array(12).fill(4));
  const [captured, setCaptured] = useState({ player: 0, ai: 0 });
  const [message, setMessage] = useState('Click any of your bottom pits (4 seeds) to sow!');
  const [over, setOver] = useState(false);

  function sow(board: number[], startIdx: number, isPlayer: boolean) {
    const next = [...board];
    let seeds = next[startIdx];
    next[startIdx] = 0;
    let idx = startIdx;

    while (seeds > 0) {
      idx = (idx + 1) % 12;
      if (idx === startIdx) continue;
      next[idx] += 1;
      seeds -= 1;
    }

    // Capture 2 or 3 seeds in opponent's row
    let gained = 0;
    let check = idx;
    const oppMin = isPlayer ? 6 : 0;
    const oppMax = isPlayer ? 11 : 5;
    while (check >= oppMin && check <= oppMax && (next[check] === 2 || next[check] === 3)) {
      gained += next[check];
      next[check] = 0;
      check = (check + 11) % 12;
    }

    return { next, gained };
  }

  function handlePlayerMove(pitIdx: number) {
    if (over || pits[pitIdx] === 0) return;
    const { next, gained } = sow(pits, pitIdx, true);
    const nextPlayerCap = captured.player + gained;

    // AI picks its highest-yielding or non-empty pit
    const aiChoices = [6, 7, 8, 9, 10, 11].filter((i) => next[i] > 0);
    if (aiChoices.length === 0 || nextPlayerCap >= 25) {
      setPits(next);
      setCaptured({ player: nextPlayerCap, ai: captured.ai });
      setOver(true);
      setMessage('Game over! You won Ayò Olọ́pọ́n!');
      onWin();
      return;
    }

    let bestAiPit = aiChoices[0];
    let bestAiGain = -1;
    for (const c of aiChoices) {
      const sim = sow(next, c, false);
      if (sim.gained > bestAiGain) {
        bestAiGain = sim.gained;
        bestAiPit = c;
      }
    }

    const aiRes = sow(next, bestAiPit, false);
    const nextAiCap = captured.ai + aiRes.gained;

    setPits(aiRes.next);
    setCaptured({ player: nextPlayerCap, ai: nextAiCap });

    if (nextPlayerCap >= 25) {
      setOver(true);
      setMessage('Victory! You captured 25+ seeds!');
      onWin();
    } else if (nextAiCap >= 25) {
      setOver(true);
      setMessage('AI captured 25+ seeds this round.');
    } else {
      setMessage(
        gained > 0
          ? `Nice! You captured ${gained} seed(s). AI played pit ${bestAiPit - 5}.`
          : `You sowed pit ${pitIdx + 1}. AI played pit ${bestAiPit - 5}${aiRes.gained > 0 ? ` (+${aiRes.gained})` : ''}.`,
      );
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Ayò Olọ́pọ́n</h3>
          <p className="text-xs text-slate-400">{message}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPits(Array(12).fill(4));
            setCaptured({ player: 0, ai: 0 });
            setOver(false);
            setMessage('Fresh Ayò board ready!');
          }}
          className="rounded-lg border border-border p-1.5 text-slate-300 hover:bg-white/10"
          aria-label="Reset Ayo"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[#0b1221] px-4 py-2 text-xs font-bold">
        <span className="text-secondary">Your seeds: {captured.player} / 25</span>
        <span className="text-primary">AI seeds: {captured.ai} / 25</span>
      </div>

      {/* Carved Wooden Board */}
      <div className="rounded-2xl border border-amber-800/60 bg-gradient-to-b from-[#3b2314] to-[#29170c] p-3 space-y-2.5 shadow-inner">
        {/* AI Top Row (11 down to 6) */}
        <div className="grid grid-cols-6 gap-2">
          {[11, 10, 9, 8, 7, 6].map((idx) => (
            <div
              key={idx}
              className="flex h-12 flex-col items-center justify-center rounded-full border border-amber-900/60 bg-[#1d1008] text-xs font-bold text-amber-200/80"
            >
              <span>{pits[idx]}</span>
            </div>
          ))}
        </div>

        {/* Player Bottom Row (0 to 5) */}
        <div className="grid grid-cols-6 gap-2">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <button
              key={idx}
              type="button"
              disabled={over || pits[idx] === 0}
              onClick={() => handlePlayerMove(idx)}
              className="flex h-12 flex-col items-center justify-center rounded-full border-2 border-amber-500/40 bg-[#1d1008] text-sm font-extrabold text-primary transition hover:border-primary hover:scale-105 disabled:opacity-40"
            >
              <span>{pits[idx]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
