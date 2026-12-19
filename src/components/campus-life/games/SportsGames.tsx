import { useEffect, useRef, useState } from 'react';

/* ---------- 1. Animated Dean's Cup Penalty Shootout ---------- */
export function PenaltyShootoutGame({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola', 'ETF'];
  const [hall, setHall] = useState(halls[0]);
  const [kicks, setKicks] = useState<Array<'goal' | 'miss'>>([]);
  const [aiGoals, setAiGoals] = useState(0);
  const [lastPlay, setLastPlay] = useState('Pick a corner to shoot!');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef({
    ballX: 220,
    ballY: 165,
    targetX: 220,
    targetY: 165,
    keeperX: 220,
    keeperTargetX: 220,
    animating: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const w = 440;
    const h = 195;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const loop = () => {
      const a = animRef.current;
      a.ballX += (a.targetX - a.ballX) * 0.16;
      a.ballY += (a.targetY - a.ballY) * 0.16;
      a.keeperX += (a.keeperTargetX - a.keeperX) * 0.18;

      // Pitch gradient
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, 0, w, 95);

      // Penalty box lines
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(85, 85, 270, 100);

      // Goal frame & net
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(130, 26, 180, 62);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.strokeRect(130, 26, 180, 62);

      // Goalkeeper
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(a.keeperX - 11, 56, 22, 28, 5);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(a.keeperX, 49, 7, 0, Math.PI * 2);
      ctx.fill();

      // Football
      const ballScale = Math.max(0.65, a.ballY / 165);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(a.ballX, a.ballY, 9 * ballScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const goals = kicks.filter((k) => k === 'goal').length;

  function shoot(spot: 'Left' | 'Center' | 'Right') {
    if (kicks.length >= 5) return;
    const spots = ['Left', 'Center', 'Right'] as const;
    const keeper = spots[Math.floor(Math.random() * 3)];
    const xMap = { Left: 155, Center: 220, Right: 285 };

    animRef.current.ballX = 220;
    animRef.current.ballY = 165;
    animRef.current.targetX = xMap[spot];
    animRef.current.targetY = 56;
    animRef.current.keeperX = 220;
    animRef.current.keeperTargetX = xMap[keeper];

    const scored = spot !== keeper;
    const aiScored = Math.random() < 0.55;
    const nextKicks: Array<'goal' | 'miss'> = [...kicks, scored ? 'goal' : 'miss'];
    const nextGoals = nextKicks.filter((k) => k === 'goal').length;
    const nextAi = aiGoals + (aiScored ? 1 : 0);

    setKicks(nextKicks);
    setAiGoals(nextAi);
    setLastPlay(
      scored
        ? `GOAL! Top-bin ${spot} (keeper dove ${keeper}).`
        : `SAVED! Keeper read ${keeper}.`,
    );

    if (nextKicks.length === 5 && nextGoals > nextAi) {
      onWin();
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Dean’s Cup Penalty Shootout
          </h3>
          <p className="text-xs text-slate-400">OAU Sports Complex Main Bowl</p>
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

      <canvas ref={canvasRef} className="w-full rounded-xl border border-border" />

      <div className="flex items-center justify-between rounded-xl bg-background/60 px-4 py-2 text-xs font-bold">
        <span className="text-secondary">
          {hall}: {goals}
        </span>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`size-3 rounded-full ${
                kicks[idx] === 'goal'
                  ? 'bg-emerald-400'
                  : kicks[idx] === 'miss'
                    ? 'bg-rose-500'
                    : 'bg-slate-700'
              }`}
            />
          ))}
        </div>
        <span className="text-primary">Rivals: {aiGoals}</span>
      </div>

      <p className="text-center text-xs font-semibold text-slate-200">{lastPlay}</p>

      {kicks.length < 5 ? (
        <div className="grid grid-cols-3 gap-2">
          {(['Left', 'Center', 'Right'] as const).map((spot) => (
            <button
              key={spot}
              type="button"
              onClick={() => shoot(spot)}
              className="rounded-xl bg-secondary py-2 text-xs font-bold text-secondary-foreground hover:brightness-105"
            >
              Shoot {spot}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs">
          <span className="font-bold text-white">
            {goals > aiGoals
              ? 'Victory! You won the Dean’s Cup shootout!'
              : goals === aiGoals
                ? 'Draw after 5 kicks!'
                : 'Rivals won this round.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setKicks([]);
              setAiGoals(0);
              setLastPlay('New shootout ready!');
              animRef.current.ballX = 220;
              animRef.current.ballY = 165;
              animRef.current.targetX = 220;
              animRef.current.targetY = 165;
              animRef.current.keeperTargetX = 220;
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

/* ---------- 2. Live 2D Inter-Hall Table Tennis ---------- */
export function TableTennisGame({ onWin }: { onWin: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scores, setScores] = useState({ player: 0, ai: 0 });
  const [playing, setPlaying] = useState(false);
  const gameRef = useRef({
    playing: false,
    playerY: 95,
    aiY: 95,
    bx: 220,
    by: 105,
    vx: 3.4,
    vy: 2.2,
    pScore: 0,
    aScore: 0,
  });

  function startMatch() {
    const g = gameRef.current;
    g.playing = true;
    g.pScore = 0;
    g.aScore = 0;
    g.bx = 220;
    g.by = 105;
    g.vx = 3.5;
    g.vy = 2.0;
    setScores({ player: 0, ai: 0 });
    setPlaying(true);
  }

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
      const g = gameRef.current;

      // Table surface
      ctx.fillStyle = '#0f3460';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(w / 2, 4);
      ctx.lineTo(w / 2, h - 4);
      ctx.stroke();
      ctx.setLineDash([]);

      if (g.playing) {
        g.bx += g.vx;
        g.by += g.vy;

        if (g.by <= 10 || g.by >= h - 10) g.vy *= -1;

        // AI paddle tracks ball smoothly
        const aiCenter = g.aiY + 22;
        if (aiCenter < g.by - 6) g.aiY += 2.6;
        else if (aiCenter > g.by + 6) g.aiY -= 2.6;
        g.aiY = Math.max(8, Math.min(h - 52, g.aiY));

        // Player paddle hit (left)
        if (g.bx <= 24 && g.by >= g.playerY && g.by <= g.playerY + 46 && g.vx < 0) {
          g.vx = Math.min(6.4, Math.abs(g.vx) * 1.05);
          const offset = (g.by - (g.playerY + 23)) / 23;
          g.vy = offset * 4.2;
        }

        // AI paddle hit (right)
        if (g.bx >= w - 24 && g.by >= g.aiY && g.by <= g.aiY + 46 && g.vx > 0) {
          g.vx = -Math.min(6.4, Math.abs(g.vx) * 1.04);
        }

        // Score point
        if (g.bx < 0) {
          g.aScore += 1;
          g.bx = w / 2;
          g.by = h / 2;
          g.vx = 3.4;
          setScores({ player: g.pScore, ai: g.aScore });
        } else if (g.bx > w) {
          g.pScore += 1;
          g.bx = w / 2;
          g.by = h / 2;
          g.vx = -3.4;
          setScores({ player: g.pScore, ai: g.aScore });
        }

        if (g.pScore >= 7 || g.aScore >= 7) {
          g.playing = false;
          setPlaying(false);
          if (g.pScore >= 7) onWin();
        }
      }

      // Paddles & Ball
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(12, g.playerY, 9, 46, 4);
      ctx.fill();

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(w - 21, g.aiY, 9, 46, 4);
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(g.bx, g.by, 6, 0, Math.PI * 2);
      ctx.fill();

      if (!g.playing) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.65)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 15px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          g.pScore >= 7
            ? 'YOU WON THE SET!'
            : g.aScore >= 7
              ? 'FAJUYI AI TOOK THE SET'
              : 'INTER-HALL TABLE TENNIS',
          w / 2,
          h / 2 - 4,
        );
        ctx.fillStyle = '#facc15';
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillText('Move mouse/finger vertically · First to 7 wins +₦PC 200', w / 2, h / 2 + 16);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [onWin]);

  function handleMove(clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * 210;
    gameRef.current.playerY = Math.max(8, Math.min(210 - 52, y - 23));
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Inter-Hall Table Tennis
          </h3>
          <p className="text-xs text-slate-400">Move paddle with mouse or touch · First to 7</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-secondary/15 px-2.5 py-1 text-secondary">
            You {scores.player}
          </span>
          <span className="rounded-lg bg-primary/15 px-2.5 py-1 text-primary">
            AI {scores.ai}
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={(e) => handleMove(e.clientY)}
        onTouchMove={(e) => {
          if (e.touches[0]) handleMove(e.touches[0].clientY);
        }}
        className="w-full cursor-ns-resize rounded-xl border border-border"
      />
      <button
        type="button"
        onClick={startMatch}
        className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground"
      >
        {playing ? 'Restart Match' : 'Start Live Match'}
      </button>
    </div>
  );
}
