import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

/* ---------- 1. Campus 2048 (with Keyboard & Polished Tiles) ---------- */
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

const TILE_STYLES: Record<number, string> = {
  0: 'bg-slate-800/50 text-transparent',
  2: 'bg-slate-700 text-white',
  4: 'bg-slate-600 text-white',
  8: 'bg-amber-600 text-white',
  16: 'bg-orange-500 text-white',
  32: 'bg-rose-500 text-white',
  64: 'bg-emerald-500 text-emerald-950',
  128: 'bg-primary text-primary-foreground shadow-md shadow-primary/30',
  256: 'bg-yellow-300 text-slate-950 shadow-md shadow-yellow-300/30',
  512: 'bg-cyan-400 text-slate-950 shadow-md',
};

export function Campus2048({
  onScoreMilestone,
}: {
  onScoreMilestone: (score: number) => void;
}) {
  const [board, setBoard] = useState<number[]>(() => create2048Board());
  const [score, setScore] = useState(0);
  const [rewarded, setRewarded] = useState(false);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      setBoard((prev) => {
        const next = [...prev];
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

        const changed = next.some((v, idx) => v !== prev[idx]);
        if (!changed) return prev;

        const empties = next
          .map((v, idx) => (v === 0 ? idx : -1))
          .filter((idx) => idx !== -1);
        if (empties.length > 0) {
          const pick = empties[Math.floor(Math.random() * empties.length)];
          next[pick] = Math.random() < 0.85 ? 2 : 4;
        }

        setScore((s) => {
          const updated = s + gainedTotal;
          if (!rewarded && updated >= 120) {
            setRewarded(true);
            onScoreMilestone(updated);
          }
          return updated;
        });

        return next;
      });
    },
    [onScoreMilestone, rewarded],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        move('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        move('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        move('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        move('down');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Campus 2048</h3>
          <p className="text-xs text-slate-400">
            Use Arrow keys or buttons · Reach 120+ pts for +₦PC 200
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
            className={`flex h-14 items-center justify-center rounded-lg font-display text-base font-extrabold transition-all ${
              TILE_STYLES[val] ?? 'bg-primary text-primary-foreground'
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

/* ---------- 2. Shuttle Dodge (60fps Canvas Runner) ---------- */
export function ShuttleDodgeGame({
  onReward,
}: {
  onReward: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'idle' | 'playing' | 'over'>('idle');
  const [distance, setDistance] = useState(0);
  const [best, setBest] = useState(0);
  const stateRef = useRef({
    status: 'idle' as 'idle' | 'playing' | 'over',
    py: 0,
    vy: 0,
    dist: 0,
    speed: 3.4,
    rewarded: false,
    obstacles: [] as Array<{ x: number; w: number; h: number; kind: 'korope' | 'cone' }>,
    spawnTimer: 0,
  });

  const jump = useCallback(() => {
    const st = stateRef.current;
    if (st.status !== 'playing') {
      st.status = 'playing';
      st.py = 0;
      st.vy = 0;
      st.dist = 0;
      st.speed = 3.4;
      st.rewarded = false;
      st.obstacles = [];
      st.spawnTimer = 45;
      setStatus('playing');
      setDistance(0);
      return;
    }
    if (st.py === 0) {
      st.vy = -10.5;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const w = 440;
    const h = 210;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const groundY = 170;
    let t = 0;

    const loop = () => {
      t += 1;
      const st = stateRef.current;

      // Sky & OAU background
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0b1221');
      grad.addColorStop(1, '#152544');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Parallax stars / lights
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 85 - t * 0.6) % (w + 40) + w + 40) % (w + 40) - 20;
        ctx.fillRect(sx, 24 + (i % 3) * 18, 2, 2);
      }

      // Ground & road dashes
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, groundY, w, 14);
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 12; i++) {
        const dx = ((i * 46 - t * st.speed) % (w + 46) + w + 46) % (w + 46) - 20;
        ctx.fillRect(dx, groundY + 6, 22, 2);
      }

      if (st.status === 'playing') {
        st.vy += 0.55;
        st.py += st.vy;
        if (st.py >= 0) {
          st.py = 0;
          st.vy = 0;
        }

        st.dist += 0.35;
        st.speed = Math.min(6.4, 3.4 + st.dist / 160);
        const rounded = Math.floor(st.dist);
        if (t % 4 === 0) setDistance(rounded);
        if (!st.rewarded && rounded >= 120) {
          st.rewarded = true;
          onReward(rounded);
        }

        st.spawnTimer -= 1;
        if (st.spawnTimer <= 0) {
          const isKorope = Math.random() < 0.6;
          st.obstacles.push({
            x: w + 20,
            w: isKorope ? 34 : 18,
            h: isKorope ? 22 : 20,
            kind: isKorope ? 'korope' : 'cone',
          });
          st.spawnTimer = 60 + Math.floor(Math.random() * 45);
        }

        for (const ob of st.obstacles) {
          ob.x -= st.speed;
        }
        st.obstacles = st.obstacles.filter((ob) => ob.x + ob.w > -10);

        // Collision check
        const px = 56;
        const pyBottom = groundY + st.py;
        for (const ob of st.obstacles) {
          const hitX = px + 12 > ob.x + 3 && px - 8 < ob.x + ob.w - 3;
          const hitY = pyBottom > groundY - ob.h + 3;
          if (hitX && hitY) {
            st.status = 'over';
            setStatus('over');
            setBest((b) => Math.max(b, rounded));
            setDistance(rounded);
            break;
          }
        }
      }

      // Draw obstacles
      for (const ob of st.obstacles) {
        if (ob.kind === 'korope') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.roundRect(ob.x, groundY - ob.h, ob.w, ob.h - 4, 4);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ob.x + 4, groundY - ob.h + 4, 10, 7);
          ctx.fillRect(ob.x + 18, groundY - ob.h + 4, 10, 7);
          ctx.beginPath();
          ctx.arc(ob.x + 8, groundY - 3, 4, 0, Math.PI * 2);
          ctx.arc(ob.x + ob.w - 8, groundY - 3, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(ob.x + ob.w / 2, groundY - ob.h);
          ctx.lineTo(ob.x + ob.w, groundY);
          ctx.lineTo(ob.x, groundY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Draw running student
      const px = 56;
      const py = groundY + st.py;
      const legSwing = st.status === 'playing' && st.py === 0 ? Math.sin(t * 0.35) * 5 : 0;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py - 12);
      ctx.lineTo(px + legSwing, py);
      ctx.moveTo(px, py - 12);
      ctx.lineTo(px - legSwing, py);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(px - 7, py - 26, 14, 15, 4);
      ctx.fill();

      ctx.fillStyle = '#8d5524';
      ctx.beginPath();
      ctx.arc(px, py - 32, 6, 0, Math.PI * 2);
      ctx.fill();

      // Overlay prompt
      if (st.status !== 'playing') {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.68)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 15px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          st.status === 'idle' ? 'SHUTTLE DODGE · TAP TO RUN' : `GAME OVER · ${Math.floor(st.dist)}m`,
          w / 2,
          h / 2 - 6,
        );
        ctx.fillStyle = '#facc15';
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillText('Click canvas to jump over OAU koropes', w / 2, h / 2 + 16);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [onReward]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Shuttle Dodge (OAU Run)
          </h3>
          <p className="text-xs text-slate-400">
            Reach 120m to earn +₦PC 200 &amp; +6 Clout
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-secondary/15 px-2.5 py-1 text-secondary">
            {distance}m
          </span>
          <span className="rounded-lg bg-primary/15 px-2.5 py-1 text-primary">
            Best {best}m
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onClick={jump}
        className="w-full cursor-pointer rounded-xl border border-border"
      />
      <button
        type="button"
        onClick={jump}
        className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground"
      >
        {status === 'playing' ? 'Jump!' : 'Start / Retry'}
      </button>
    </div>
  );
}

/* ---------- 3. Moremi Fly (60fps Canvas Arcade) ---------- */
export function MoremiFlyGame({ onReward }: { onReward: (score: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gates, setGates] = useState(0);
  const [best, setBest] = useState(0);
  const stateRef = useRef({
    status: 'idle' as 'idle' | 'playing' | 'over',
    y: 100,
    vy: 0,
    score: 0,
    rewarded: false,
    pipes: [] as Array<{ x: number; gapY: number; passed: boolean }>,
  });

  const flap = useCallback(() => {
    const st = stateRef.current;
    if (st.status !== 'playing') {
      st.status = 'playing';
      st.y = 95;
      st.vy = -4.8;
      st.score = 0;
      st.rewarded = false;
      st.pipes = [{ x: 340, gapY: 95, passed: false }];
      setGates(0);
      return;
    }
    st.vy = -5.2;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const w = 440;
    const h = 210;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const loop = () => {
      const st = stateRef.current;
      ctx.fillStyle = '#0f1b33';
      ctx.fillRect(0, 0, w, h);

      if (st.status === 'playing') {
        st.vy += 0.25;
        st.y += st.vy;

        for (const p of st.pipes) {
          p.x -= 2.3;
          if (!p.passed && p.x + 26 < 80) {
            p.passed = true;
            st.score += 1;
            setGates(st.score);
            if (!st.rewarded && st.score >= 5) {
              st.rewarded = true;
              onReward(st.score);
            }
          }
        }
        const last = st.pipes[st.pipes.length - 1];
        if (!last || last.x < w - 150) {
          st.pipes.push({
            x: w + 20,
            gapY: 55 + Math.random() * 95,
            passed: false,
          });
        }
        st.pipes = st.pipes.filter((p) => p.x > -40);

        // Collision
        if (st.y < 8 || st.y > h - 8) {
          st.status = 'over';
          setBest((b) => Math.max(b, st.score));
        }
        for (const p of st.pipes) {
          if (80 + 9 > p.x && 80 - 9 < p.x + 28) {
            if (st.y - 9 < p.gapY - 34 || st.y + 9 > p.gapY + 34) {
              st.status = 'over';
              setBest((b) => Math.max(b, st.score));
            }
          }
        }
      }

      // Draw pipes
      for (const p of st.pipes) {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(p.x, 0, 28, p.gapY - 34);
        ctx.fillRect(p.x, p.gapY + 34, 28, h - (p.gapY + 34));
      }

      // Draw bird
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(80, st.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(84, st.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();

      if (st.status !== 'playing') {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.65)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 15px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          st.status === 'idle' ? 'MOREMI FLY · TAP TO FLAP' : `SCORE: ${st.score} GATES`,
          w / 2,
          h / 2 - 4,
        );
        ctx.fillStyle = '#facc15';
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillText('Pass 5 gates for +₦PC 200 & +6 Clout', w / 2, h / 2 + 16);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [onReward]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Moremi Fly</h3>
          <p className="text-xs text-slate-400">Clear 5 gates to earn +₦PC 200</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-secondary/15 px-2.5 py-1 text-secondary">
            {gates} gates
          </span>
          <span className="rounded-lg bg-primary/15 px-2.5 py-1 text-primary">
            Best {best}
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onClick={flap}
        className="w-full cursor-pointer rounded-xl border border-border"
      />
      <button
        type="button"
        onClick={flap}
        className="w-full rounded-xl bg-secondary py-2 text-xs font-bold text-secondary-foreground"
      >
        Flap / Start
      </button>
    </div>
  );
}
