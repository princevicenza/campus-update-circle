import { useCallback, useEffect, useRef, useState } from 'react';

interface PlayerEntity {
  id: string;
  team: 'home' | 'away';
  role: 'gk' | 'def' | 'mid' | 'fwd';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
}

const W = 540;
const H = 310;

function createRoster(): PlayerEntity[] {
  return [
    // Home (left -> right, emerald)
    { id: 'h-gk', team: 'home', role: 'gk', x: 34, y: H / 2, homeX: 34, homeY: H / 2, vx: 0, vy: 0 },
    { id: 'h-def', team: 'home', role: 'def', x: 135, y: H * 0.34, homeX: 135, homeY: H * 0.34, vx: 0, vy: 0 },
    { id: 'h-mid', team: 'home', role: 'mid', x: 195, y: H * 0.66, homeX: 195, homeY: H * 0.66, vx: 0, vy: 0 },
    { id: 'h-fwd', team: 'home', role: 'fwd', x: 245, y: H / 2, homeX: 245, homeY: H / 2, vx: 0, vy: 0 },
    // Away (right -> left, amber)
    { id: 'a-gk', team: 'away', role: 'gk', x: W - 34, y: H / 2, homeX: W - 34, homeY: H / 2, vx: 0, vy: 0 },
    { id: 'a-def', team: 'away', role: 'def', x: W - 135, y: H * 0.66, homeX: W - 135, homeY: H * 0.66, vx: 0, vy: 0 },
    { id: 'a-mid', team: 'away', role: 'mid', x: W - 195, y: H * 0.34, homeX: W - 195, homeY: H * 0.34, vx: 0, vy: 0 },
    { id: 'a-fwd', team: 'away', role: 'fwd', x: W - 245, y: H / 2, homeX: W - 245, homeY: H / 2, vx: 0, vy: 0 },
  ];
}

export function DeansCupMatchGame({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola'];
  const [hall, setHall] = useState(halls[0]);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState({ home: 0, away: 0 });
  const [timeLeft, setTimeLeft] = useState(60);
  const [banner, setBanner] = useState('Kick off a live 4v4 OAU Stadium match!');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const matchRef = useRef({
    playing: false,
    players: createRoster(),
    controlledId: 'h-fwd',
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, ownerId: null as string | null },
    homeScore: 0,
    awayScore: 0,
    goalFlash: 0,
    goalText: '',
    seconds: 60,
    frameCount: 0,
  });

  const resetPositions = useCallback(() => {
    const m = matchRef.current;
    m.players = createRoster();
    m.controlledId = 'h-fwd';
    m.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, ownerId: null };
  }, []);

  const startMatch = useCallback(() => {
    const m = matchRef.current;
    m.playing = true;
    m.homeScore = 0;
    m.awayScore = 0;
    m.seconds = 60;
    m.goalFlash = 0;
    resetPositions();
    setScore({ home: 0, away: 0 });
    setTimeLeft(60);
    setBanner('LIVE: Great Ife Sports Complex · Dribble, Pass (E) & Shoot (Space)!');
    setPlaying(true);
  }, [resetPositions]);

  const doPass = useCallback(() => {
    const m = matchRef.current;
    if (!m.playing) return;
    const owner = m.players.find((p) => p.id === m.ball.ownerId);
    if (!owner || owner.team !== 'home') {
      // Switch to closest home player to ball
      const homeOutfield = m.players.filter((p) => p.team === 'home' && p.role !== 'gk');
      homeOutfield.sort(
        (a, b) =>
          Math.hypot(a.x - m.ball.x, a.y - m.ball.y) -
          Math.hypot(b.x - m.ball.x, b.y - m.ball.y),
      );
      if (homeOutfield[0]) m.controlledId = homeOutfield[0].id;
      return;
    }

    const mates = m.players.filter((p) => p.team === 'home' && p.id !== owner.id);
    mates.sort((a, b) => b.x - a.x); // Prefer forward-most open teammate
    const target = mates[0];
    if (!target) return;
    const angle = Math.atan2(target.y - owner.y, target.x - owner.x);
    m.ball.ownerId = null;
    m.ball.x = owner.x + Math.cos(angle) * 14;
    m.ball.y = owner.y + Math.sin(angle) * 14;
    m.ball.vx = Math.cos(angle) * 6.5;
    m.ball.vy = Math.sin(angle) * 6.5;
    m.controlledId = target.id;
  }, []);

  const doShoot = useCallback(() => {
    const m = matchRef.current;
    if (!m.playing) return;
    const owner = m.players.find((p) => p.id === m.ball.ownerId);
    if (!owner || owner.team !== 'home') return;

    const aimY = H / 2 + (Math.random() - 0.5) * 48;
    const angle = Math.atan2(aimY - owner.y, W - 20 - owner.x);
    m.ball.ownerId = null;
    m.ball.x = owner.x + Math.cos(angle) * 15;
    m.ball.y = owner.y + Math.sin(angle) * 15;
    m.ball.vx = Math.cos(angle) * 9.2;
    m.ball.vy = Math.sin(angle) * 9.2;
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' && matchRef.current.playing) {
        e.preventDefault();
        doShoot();
      } else if ((e.key === 'e' || e.key === 'E') && matchRef.current.playing) {
        e.preventDefault();
        doPass();
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      keysRef.current[e.key.toLowerCase()] = false;
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [doPass, doShoot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const goalTop = H / 2 - 44;
    const goalBot = H / 2 + 44;

    const loop = () => {
      const m = matchRef.current;
      m.frameCount += 1;

      // Striped Stadium Pitch
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#065f46' : '#047857';
        ctx.fillRect((W / 10) * i, 0, W / 10 + 1, H);
      }

      // Pitch markings
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 14, W - 40, H - 28);
      ctx.beginPath();
      ctx.moveTo(W / 2, 14);
      ctx.lineTo(W / 2, H - 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 36, 0, Math.PI * 2);
      ctx.stroke();
      // Penalty boxes
      ctx.strokeRect(20, H / 2 - 68, 66, 136);
      ctx.strokeRect(W - 86, H / 2 - 68, 66, 136);

      // Goals
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(6, goalTop, 14, 88);
      ctx.fillRect(W - 20, goalTop, 14, 88);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(6, goalTop, 14, 88);
      ctx.strokeRect(W - 20, goalTop, 14, 88);

      if (m.playing) {
        if (m.frameCount % 60 === 0) {
          m.seconds -= 1;
          setTimeLeft(m.seconds);
          if (m.seconds <= 0) {
            m.playing = false;
            setPlaying(false);
            if (m.homeScore > m.awayScore) {
              setBanner(`FULL TIME! ${hall} won ${m.homeScore}–${m.awayScore}!`);
              onWin();
            } else {
              setBanner(`FULL TIME: ${m.homeScore}–${m.awayScore}. Play again!`);
            }
          }
        }

        if (m.goalFlash > 0) {
          m.goalFlash -= 1;
        } else {
          // Player movement
          const k = keysRef.current;
          const sprint = k['shift'] ? 1.45 : 1;
          const controlled = m.players.find((p) => p.id === m.controlledId);
          if (controlled) {
            let dx = 0;
            let dy = 0;
            if (k['arrowleft'] || k['a']) dx -= 1;
            if (k['arrowright'] || k['d']) dx += 1;
            if (k['arrowup'] || k['w']) dy -= 1;
            if (k['arrowdown'] || k['s']) dy += 1;
            const len = Math.hypot(dx, dy) || 1;
            if (dx !== 0 || dy !== 0) {
              controlled.vx = (dx / len) * 2.8 * sprint;
              controlled.vy = (dy / len) * 2.8 * sprint;
            } else {
              controlled.vx *= 0.6;
              controlled.vy *= 0.6;
            }
          }

          // AI teammates & opponents
          for (const p of m.players) {
            if (p.id === m.controlledId) continue;

            if (p.role === 'gk') {
              const targetY = Math.max(goalTop + 10, Math.min(goalBot - 10, m.ball.y));
              p.vy = (targetY - p.y) * 0.09;
              p.vx = (p.homeX - p.x) * 0.1;
            } else if (p.team === 'away') {
              // Away AI presses ball or returns to shape
              const distBall = Math.hypot(m.ball.x - p.x, m.ball.y - p.y);
              if (m.ball.ownerId === p.id) {
                // Dribble toward left goal and shoot when close
                const angle = Math.atan2(H / 2 - p.y, 20 - p.x);
                p.vx = Math.cos(angle) * 2.2;
                p.vy = Math.sin(angle) * 2.2;
                if (p.x < 155 && Math.random() < 0.05) {
                  m.ball.ownerId = null;
                  m.ball.vx = Math.cos(angle) * 8.2;
                  m.ball.vy = Math.sin(angle) * 8.2 + (Math.random() - 0.5) * 1.8;
                }
              } else if (distBall < 150) {
                const angle = Math.atan2(m.ball.y - p.y, m.ball.x - p.x);
                p.vx = Math.cos(angle) * 1.95;
                p.vy = Math.sin(angle) * 1.95;
              } else {
                p.vx = (p.homeX - p.x) * 0.03;
                p.vy = (p.homeY - p.y) * 0.03;
              }
            } else {
              // Home AI teammates push up when home has ball
              const pushX = m.ball.ownerId?.startsWith('h-') ? 55 : -15;
              p.vx = (p.homeX + pushX - p.x) * 0.035;
              p.vy = (p.homeY - p.y) * 0.035;
            }
          }

          // Update player positions & ball pickup
          for (const p of m.players) {
            p.x = Math.max(24, Math.min(W - 24, p.x + p.vx));
            p.y = Math.max(18, Math.min(H - 18, p.y + p.vy));

            if (!m.ball.ownerId) {
              const d = Math.hypot(p.x - m.ball.x, p.y - m.ball.y);
              if (d < 13) {
                m.ball.ownerId = p.id;
                if (p.team === 'home' && p.role !== 'gk') {
                  m.controlledId = p.id;
                }
                // GK clears immediately
                if (p.role === 'gk') {
                  m.ball.ownerId = null;
                  m.ball.vx = p.team === 'home' ? 6.5 : -6.5;
                  m.ball.vy = (Math.random() - 0.5) * 3;
                }
              }
            } else if (m.ball.ownerId !== p.id) {
              // Tackle check
              const owner = m.players.find((o) => o.id === m.ball.ownerId);
              if (owner && owner.team !== p.team) {
                const d = Math.hypot(p.x - owner.x, p.y - owner.y);
                if (d < 14 && Math.random() < 0.08) {
                  m.ball.ownerId = p.id;
                  if (p.team === 'home' && p.role !== 'gk') m.controlledId = p.id;
                }
              }
            }
          }

          // Update ball
          if (m.ball.ownerId) {
            const owner = m.players.find((p) => p.id === m.ball.ownerId);
            if (owner) {
              const dir = owner.team === 'home' ? 1 : -1;
              m.ball.x = owner.x + (owner.vx !== 0 ? Math.sign(owner.vx) * 10 : dir * 10);
              m.ball.y = owner.y + owner.vy * 1.5;
            }
          } else {
            m.ball.x += m.ball.vx;
            m.ball.y += m.ball.vy;
            m.ball.vx *= 0.965;
            m.ball.vy *= 0.965;

            if (m.ball.y < 16 || m.ball.y > H - 16) {
              m.ball.vy *= -0.8;
              m.ball.y = Math.max(16, Math.min(H - 16, m.ball.y));
            }

            // Goal check
            if (m.ball.x >= W - 20 && m.ball.y >= goalTop && m.ball.y <= goalBot) {
              m.homeScore += 1;
              setScore({ home: m.homeScore, away: m.awayScore });
              m.goalFlash = 55;
              m.goalText = `GOAL FOR ${hall.toUpperCase()}!`;
              setBanner(`GOAL! ${hall} ${m.homeScore}–${m.awayScore} Rivals!`);
              resetPositions();
            } else if (m.ball.x <= 20 && m.ball.y >= goalTop && m.ball.y <= goalBot) {
              m.awayScore += 1;
              setScore({ home: m.homeScore, away: m.awayScore });
              m.goalFlash = 55;
              m.goalText = 'RIVALS SCORE!';
              setBanner(`Rivals scored! ${m.homeScore}–${m.awayScore}`);
              resetPositions();
            } else if (m.ball.x < 20 || m.ball.x > W - 20) {
              m.ball.vx *= -0.75;
              m.ball.x = Math.max(20, Math.min(W - 20, m.ball.x));
            }
          }
        }
      }

      // Draw players
      for (const p of m.players) {
        const isControlled = p.id === m.controlledId && m.playing;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 8, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isControlled) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle =
          p.role === 'gk'
            ? p.team === 'home'
              ? '#38bdf8'
              : '#f43f5e'
            : p.team === 'home'
              ? '#10b981'
              : '#facc15';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw ball
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(m.ball.x, m.ball.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Goal Flash Overlay
      if (m.goalFlash > 0) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.7)';
        ctx.fillRect(0, H / 2 - 28, W, 56);
        ctx.fillStyle = '#facc15';
        ctx.font = '800 22px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.goalText, W / 2, H / 2 + 8);
      } else if (!m.playing) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.65)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 17px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DEAN’S CUP STADIUM · 4v4 LIVE MATCH', W / 2, H / 2 - 6);
        ctx.fillStyle = '#facc15';
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillText('WASD/Arrows: Dribble · E: Pass · Space: Shoot', W / 2, H / 2 + 16);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [hall, onWin, resetPositions]);

  function holdKey(key: string, down: boolean) {
    keysRef.current[key] = down;
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Dean’s Cup Stadium · 4v4 Live Football
          </h3>
          <p className="text-xs text-slate-400">{banner}</p>
        </div>
        <div className="flex items-center gap-2">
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
          <span className="rounded-lg bg-primary/15 px-3 py-1 text-xs font-bold text-primary tabular-nums">
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[#0b1221] px-4 py-2 text-sm font-extrabold">
        <span className="text-secondary">
          {hall}: {score.home}
        </span>
        <span className="text-xs text-slate-400">OAU SPORTS COMPLEX</span>
        <span className="text-primary">Rivals: {score.away}</span>
      </div>

      <canvas ref={canvasRef} className="w-full rounded-xl border border-border" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {[
            { label: '←', k: 'arrowleft' },
            { label: '↑', k: 'arrowup' },
            { label: '↓', k: 'arrowdown' },
            { label: '→', k: 'arrowright' },
          ].map((btn) => (
            <button
              key={btn.k}
              type="button"
              onMouseDown={() => holdKey(btn.k, true)}
              onMouseUp={() => holdKey(btn.k, false)}
              onMouseLeave={() => holdKey(btn.k, false)}
              onTouchStart={() => holdKey(btn.k, true)}
              onTouchEnd={() => holdKey(btn.k, false)}
              className="size-9 rounded-xl border border-border bg-background font-bold text-white hover:border-primary"
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={doPass}
            className="rounded-xl border border-secondary/50 bg-secondary/15 px-4 py-2 text-xs font-bold text-secondary hover:bg-secondary/25"
          >
            Pass (E)
          </button>
          <button
            type="button"
            onClick={doShoot}
            className="rounded-xl bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground hover:brightness-105"
          >
            Shoot (Space)
          </button>
          <button
            type="button"
            onClick={startMatch}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:brightness-105"
          >
            {playing ? 'Restart' : 'Kick Off'}
          </button>
        </div>
      </div>
    </div>
  );
}
