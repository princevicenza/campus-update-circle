import { Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PlayerEntity {
  id: string;
  team: 'home' | 'away';
  role: 'gk' | 'def' | 'mid' | 'fwd';
  num: number;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  stamina: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

const W = 600;
const H = 340;

// 2.5D Broadcast Camera Projection (trapezoid perspective)
function project(wx: number, wy: number) {
  const ny = wy / H; // 0 (top/far) to 1 (bottom/near)
  const scale = 0.84 + ny * 0.18;
  const px = W / 2 + (wx - W / 2) * scale;
  const py = 46 + ny * (H - 64);
  return { px, py, scale };
}

function createRoster(): PlayerEntity[] {
  return [
    { id: 'h-gk', team: 'home', role: 'gk', num: 1, name: 'K. Balogun', x: 42, y: H / 2, homeX: 42, homeY: H / 2, vx: 0, vy: 0, stamina: 100 },
    { id: 'h-def', team: 'home', role: 'def', num: 4, name: 'T. Adeyemi', x: 150, y: H * 0.32, homeX: 150, homeY: H * 0.32, vx: 0, vy: 0, stamina: 100 },
    { id: 'h-mid', team: 'home', role: 'mid', num: 8, name: 'S. Okafor', x: 220, y: H * 0.68, homeX: 220, homeY: H * 0.68, vx: 0, vy: 0, stamina: 100 },
    { id: 'h-fwd', team: 'home', role: 'fwd', num: 9, name: 'A. Ogunleye', x: 270, y: H / 2, homeX: 270, homeY: H / 2, vx: 0, vy: 0, stamina: 100 },
    { id: 'a-gk', team: 'away', role: 'gk', num: 1, name: 'GK', x: W - 42, y: H / 2, homeX: W - 42, homeY: H / 2, vx: 0, vy: 0, stamina: 100 },
    { id: 'a-def', team: 'away', role: 'def', num: 5, name: 'DEF', x: W - 150, y: H * 0.68, homeX: W - 150, homeY: H * 0.68, vx: 0, vy: 0, stamina: 100 },
    { id: 'a-mid', team: 'away', role: 'mid', num: 6, name: 'MID', x: W - 220, y: H * 0.32, homeX: W - 220, homeY: H * 0.32, vx: 0, vy: 0, stamina: 100 },
    { id: 'a-fwd', team: 'away', role: 'fwd', num: 10, name: 'FWD', x: W - 270, y: H / 2, homeX: W - 270, homeY: H / 2, vx: 0, vy: 0, stamina: 100 },
  ];
}

function playSfx(kind: 'whistle' | 'kick' | 'goal', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.09);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'whistle') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2650, now);
      osc.frequency.setValueAtTime(2780, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (kind === 'goal') {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.06, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + 0.46);
      });
    }
    window.setTimeout(() => void ctx.close(), 600);
  } catch {
    // Ignore audio errors
  }
}

export function DeansCupMatchGame({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola'];
  const [hall, setHall] = useState(halls[0]);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [banner, setBanner] = useState('EA FC Broadcast Mode · Dribble, Pass (E), Hold/Tap Shoot (Space)');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const matchRef = useRef({
    playing: false,
    players: createRoster(),
    controlledId: 'h-fwd',
    ball: { x: W / 2, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null as string | null },
    trail: [] as Array<{ x: number; y: number; z: number }>,
    confetti: [] as ConfettiPiece[],
    homeScore: 0,
    awayScore: 0,
    goalFlash: 0,
    goalText: '',
    shake: 0,
    shotCharge: 0,
    chargingShot: false,
    seconds: 60,
    frameCount: 0,
  });

  const resetPositions = useCallback(() => {
    const m = matchRef.current;
    m.players = createRoster();
    m.controlledId = 'h-fwd';
    m.ball = { x: W / 2, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null };
    m.trail = [];
    m.shotCharge = 0;
    m.chargingShot = false;
  }, []);

  const startMatch = useCallback(() => {
    const m = matchRef.current;
    m.playing = true;
    m.homeScore = 0;
    m.awayScore = 0;
    m.seconds = 60;
    m.goalFlash = 0;
    m.confetti = [];
    resetPositions();
    setBanner(`LIVE: ${hall} vs Rivals · OAU Sports Complex`);
    setPlaying(true);
    playSfx('whistle', mutedRef.current);
  }, [hall, resetPositions]);

  const doPass = useCallback(() => {
    const m = matchRef.current;
    if (!m.playing) return;
    const owner = m.players.find((p) => p.id === m.ball.ownerId);
    if (!owner || owner.team !== 'home') {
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
    mates.sort((a, b) => b.x - a.x);
    const target = mates[0];
    if (!target) return;
    const angle = Math.atan2(target.y - owner.y, target.x - owner.x);
    m.ball.ownerId = null;
    m.ball.x = owner.x + Math.cos(angle) * 14;
    m.ball.y = owner.y + Math.sin(angle) * 14;
    m.ball.vx = Math.cos(angle) * 6.8;
    m.ball.vy = Math.sin(angle) * 6.8;
    m.ball.vz = 1.6;
    m.controlledId = target.id;
    playSfx('kick', mutedRef.current);
  }, []);

  const fireShot = useCallback((powerRatio = 0.65) => {
    const m = matchRef.current;
    if (!m.playing) return;
    const owner = m.players.find((p) => p.id === m.ball.ownerId);
    if (!owner || owner.team !== 'home') return;

    const aimY = H / 2 + (Math.random() - 0.5) * 56;
    const angle = Math.atan2(aimY - owner.y, W - 24 - owner.x);
    const speed = 7.5 + powerRatio * 4.5;
    m.ball.ownerId = null;
    m.ball.x = owner.x + Math.cos(angle) * 15;
    m.ball.y = owner.y + Math.sin(angle) * 15;
    m.ball.vx = Math.cos(angle) * speed;
    m.ball.vy = Math.sin(angle) * speed;
    m.ball.vz = 2.4 + powerRatio * 2.4;
    m.shotCharge = 0;
    m.chargingShot = false;
    playSfx('kick', mutedRef.current);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' && matchRef.current.playing) {
        e.preventDefault();
        matchRef.current.chargingShot = true;
      } else if ((e.key === 'e' || e.key === 'E') && matchRef.current.playing) {
        e.preventDefault();
        doPass();
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      keysRef.current[e.key.toLowerCase()] = false;
      if (e.key === ' ' && matchRef.current.playing && matchRef.current.chargingShot) {
        fireShot(Math.max(0.35, matchRef.current.shotCharge));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [doPass, fireShot]);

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

    const goalTop = H / 2 - 46;
    const goalBot = H / 2 + 46;
    const hallCode = hall.slice(0, 3).toUpperCase();

    const loop = () => {
      const m = matchRef.current;
      m.frameCount += 1;

      if (m.chargingShot) {
        m.shotCharge = Math.min(1, m.shotCharge + 0.045);
      }

      // Update physics
      if (m.playing) {
        if (m.frameCount % 60 === 0) {
          m.seconds -= 1;
          if (m.seconds <= 0) {
            m.playing = false;
            setPlaying(false);
            playSfx('whistle', mutedRef.current);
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
          const k = keysRef.current;
          const controlled = m.players.find((p) => p.id === m.controlledId);
          if (controlled) {
            const wantsSprint = Boolean(k['shift']) && controlled.stamina > 5;
            const sprint = wantsSprint ? 1.48 : 1;
            let dx = 0;
            let dy = 0;
            if (k['arrowleft'] || k['a']) dx -= 1;
            if (k['arrowright'] || k['d']) dx += 1;
            if (k['arrowup'] || k['w']) dy -= 1;
            if (k['arrowdown'] || k['s']) dy += 1;
            const len = Math.hypot(dx, dy) || 1;
            if (dx !== 0 || dy !== 0) {
              controlled.vx = (dx / len) * 2.9 * sprint;
              controlled.vy = (dy / len) * 2.9 * sprint;
              controlled.stamina = wantsSprint
                ? Math.max(0, controlled.stamina - 0.55)
                : Math.min(100, controlled.stamina + 0.2);
            } else {
              controlled.vx *= 0.6;
              controlled.vy *= 0.6;
              controlled.stamina = Math.min(100, controlled.stamina + 0.45);
            }
          }

          for (const p of m.players) {
            if (p.id === m.controlledId) continue;
            if (p.role === 'gk') {
              const targetY = Math.max(goalTop + 10, Math.min(goalBot - 10, m.ball.y));
              p.vy = (targetY - p.y) * 0.095;
              p.vx = (p.homeX - p.x) * 0.1;
            } else if (p.team === 'away') {
              const distBall = Math.hypot(m.ball.x - p.x, m.ball.y - p.y);
              if (m.ball.ownerId === p.id) {
                const angle = Math.atan2(H / 2 - p.y, 24 - p.x);
                p.vx = Math.cos(angle) * 2.25;
                p.vy = Math.sin(angle) * 2.25;
                if (p.x < 175 && Math.random() < 0.05) {
                  m.ball.ownerId = null;
                  m.ball.vx = Math.cos(angle) * 8.4;
                  m.ball.vy = Math.sin(angle) * 8.4 + (Math.random() - 0.5) * 2;
                  m.ball.vz = 2.2;
                  playSfx('kick', mutedRef.current);
                }
              } else if (distBall < 165) {
                const angle = Math.atan2(m.ball.y - p.y, m.ball.x - p.x);
                p.vx = Math.cos(angle) * 2.0;
                p.vy = Math.sin(angle) * 2.0;
              } else {
                p.vx = (p.homeX - p.x) * 0.035;
                p.vy = (p.homeY - p.y) * 0.035;
              }
            } else {
              const pushX = m.ball.ownerId?.startsWith('h-') ? 65 : -15;
              p.vx = (p.homeX + pushX - p.x) * 0.04;
              p.vy = (p.homeY - p.y) * 0.04;
            }
          }

          for (const p of m.players) {
            p.x = Math.max(26, Math.min(W - 26, p.x + p.vx));
            p.y = Math.max(20, Math.min(H - 20, p.y + p.vy));

            if (!m.ball.ownerId && m.ball.z < 12) {
              if (Math.hypot(p.x - m.ball.x, p.y - m.ball.y) < 14) {
                m.ball.ownerId = p.id;
                m.ball.z = 0;
                m.ball.vz = 0;
                if (p.team === 'home' && p.role !== 'gk') m.controlledId = p.id;
                if (p.role === 'gk') {
                  m.ball.ownerId = null;
                  m.ball.vx = p.team === 'home' ? 6.8 : -6.8;
                  m.ball.vy = (Math.random() - 0.5) * 3.2;
                  m.ball.vz = 2.5;
                  playSfx('kick', mutedRef.current);
                }
              }
            } else if (m.ball.ownerId && m.ball.ownerId !== p.id) {
              const owner = m.players.find((o) => o.id === m.ball.ownerId);
              if (owner && owner.team !== p.team) {
                if (Math.hypot(p.x - owner.x, p.y - owner.y) < 14 && Math.random() < 0.075) {
                  m.ball.ownerId = p.id;
                  if (p.team === 'home' && p.role !== 'gk') m.controlledId = p.id;
                }
              }
            }
          }

          if (m.ball.ownerId) {
            const owner = m.players.find((p) => p.id === m.ball.ownerId);
            if (owner) {
              const dir = owner.team === 'home' ? 1 : -1;
              m.ball.x = owner.x + (owner.vx !== 0 ? Math.sign(owner.vx) * 10 : dir * 10);
              m.ball.y = owner.y + owner.vy * 1.4;
              m.ball.z = 0;
            }
          } else {
            m.ball.x += m.ball.vx;
            m.ball.y += m.ball.vy;
            m.ball.z = Math.max(0, m.ball.z + m.ball.vz);
            if (m.ball.z > 0) m.ball.vz -= 0.22;
            if (m.ball.z === 0 && Math.abs(m.ball.vz) > 0.6) m.ball.vz *= -0.45;
            else if (m.ball.z === 0) m.ball.vz = 0;

            m.ball.vx *= 0.97;
            m.ball.vy *= 0.97;

            m.trail.push({ x: m.ball.x, y: m.ball.y, z: m.ball.z });
            if (m.trail.length > 9) m.trail.shift();

            if (m.ball.y < 18 || m.ball.y > H - 18) {
              m.ball.vy *= -0.8;
              m.ball.y = Math.max(18, Math.min(H - 18, m.ball.y));
            }

            if (m.ball.x >= W - 22 && m.ball.y >= goalTop && m.ball.y <= goalBot) {
              m.homeScore += 1;
              m.goalFlash = 65;
              m.shake = 12;
              m.goalText = `GOAL! ${hall.toUpperCase()}`;
              setBanner(`GOAL! ${hall} ${m.homeScore}–${m.awayScore} Rivals!`);
              playSfx('goal', mutedRef.current);
              for (let c = 0; c < 36; c++) {
                m.confetti.push({
                  x: W - 30,
                  y: H / 2,
                  vx: (Math.random() - 0.7) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  color: ['#facc15', '#10b981', '#ffffff', '#38bdf8'][c % 4],
                  life: 65,
                });
              }
              resetPositions();
            } else if (m.ball.x <= 22 && m.ball.y >= goalTop && m.ball.y <= goalBot) {
              m.awayScore += 1;
              m.goalFlash = 65;
              m.shake = 10;
              m.goalText = 'RIVALS SCORE!';
              setBanner(`Rivals scored! ${m.homeScore}–${m.awayScore}`);
              playSfx('whistle', mutedRef.current);
              resetPositions();
            } else if (m.ball.x < 22 || m.ball.x > W - 22) {
              m.ball.vx *= -0.75;
              m.ball.x = Math.max(22, Math.min(W - 22, m.ball.x));
            }
          }
        }
      }

      // Camera shake
      ctx.save();
      if (m.shake > 0) {
        ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
        m.shake *= 0.85;
        if (m.shake < 0.4) m.shake = 0;
      }

      // 1. Stadium Backdrop & Animated Crowd Stands
      ctx.fillStyle = '#090f1d';
      ctx.fillRect(0, 0, W, H);

      // Top stadium stands
      ctx.fillStyle = '#131d33';
      ctx.fillRect(0, 0, W, 48);
      for (let i = 0; i < 48; i++) {
        const cx = 14 + (i * 12.2) % (W - 20);
        const cy = 14 + (i % 3) * 10 + Math.sin(m.frameCount * 0.1 + i) * (m.goalFlash > 0 ? 3 : 0.8);
        ctx.fillStyle = ['#facc15', '#10b981', '#e2e8f0', '#38bdf8'][i % 4];
        ctx.fillRect(cx, cy, 4, 4);
      }

      // Corner floodlight glow
      const fl = ctx.createRadialGradient(W / 2, 10, 20, W / 2, H / 2, W * 0.75);
      fl.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      fl.addColorStop(1, 'rgba(0, 0, 0, 0.28)');

      // 2. 2.5D Trapezoid Pitch Stripes
      for (let i = 0; i < 10; i++) {
        const x1 = (W / 10) * i;
        const x2 = (W / 10) * (i + 1);
        const tl = project(x1, 0);
        const tr = project(x2, 0);
        const br = project(x2, H);
        const bl = project(x1, H);
        ctx.fillStyle = i % 2 === 0 ? '#065f46' : '#047857';
        ctx.beginPath();
        ctx.moveTo(tl.px, tl.py);
        ctx.lineTo(tr.px, tr.py);
        ctx.lineTo(br.px, br.py);
        ctx.lineTo(bl.px, bl.py);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = fl;
      ctx.fillRect(0, 44, W, H - 44);

      // Pitch lines
      const drawPoly = (pts: Array<[number, number]>) => {
        ctx.beginPath();
        pts.forEach(([x, y], idx) => {
          const p = project(x, y);
          if (idx === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        });
        ctx.closePath();
        ctx.stroke();
      };

      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      drawPoly([[22, 14], [W - 22, 14], [W - 22, H - 14], [22, H - 14]]);
      const midTop = project(W / 2, 14);
      const midBot = project(W / 2, H - 14);
      ctx.beginPath();
      ctx.moveTo(midTop.px, midTop.py);
      ctx.lineTo(midBot.px, midBot.py);
      ctx.stroke();

      const cCenter = project(W / 2, H / 2);
      ctx.beginPath();
      ctx.ellipse(cCenter.px, cCenter.py, 36, 26, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawPoly([[22, H / 2 - 70], [88, H / 2 - 70], [88, H / 2 + 70], [22, H / 2 + 70]]);
      drawPoly([[W - 88, H / 2 - 70], [W - 22, H / 2 - 70], [W - 22, H / 2 + 70], [W - 88, H / 2 + 70]]);

      // 3D Goal Nets
      const drawGoal = (gx: number, depth: number) => {
        const gt = project(gx, goalTop);
        const gb = project(gx, goalBot);
        const bt = project(gx + depth, goalTop);
        const bb = project(gx + depth, goalBot);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.moveTo(gt.px, gt.py - 14);
        ctx.lineTo(bt.px, bt.py - 10);
        ctx.lineTo(bb.px, bb.py - 10);
        ctx.lineTo(gb.px, gb.py - 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(gt.px, gt.py);
        ctx.lineTo(gt.px, gt.py - 14);
        ctx.lineTo(gb.px, gb.py - 14);
        ctx.lineTo(gb.px, gb.py);
        ctx.stroke();
      };
      drawGoal(22, -16);
      drawGoal(W - 22, 16);

      // 3. Depth-sorted 2.5D Players
      const sortedPlayers = [...m.players].sort((a, b) => a.y - b.y);
      for (const p of sortedPlayers) {
        const { px, py, scale } = project(p.x, p.y);
        const isCtrl = p.id === m.controlledId && m.playing;
        const speed = Math.hypot(p.vx, p.vy);
        const legSwing = speed > 0.3 ? Math.sin(m.frameCount * 0.4) * 3.5 * scale : 0;

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 8 * scale, 4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // EA FC Active Player Ring
        if (isCtrl) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py + 2, 12 * scale, 6 * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Legs
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(px - 2.2 * scale, py - 4 * scale);
        ctx.lineTo(px - 2.2 * scale + legSwing, py + 2 * scale);
        ctx.moveTo(px + 2.2 * scale, py - 4 * scale);
        ctx.lineTo(px + 2.2 * scale - legSwing, py + 2 * scale);
        ctx.stroke();

        // Jersey
        const jersey =
          p.role === 'gk'
            ? p.team === 'home'
              ? '#38bdf8'
              : '#f43f5e'
            : p.team === 'home'
              ? '#10b981'
              : '#eab308';
        ctx.fillStyle = jersey;
        ctx.beginPath();
        ctx.roundRect(px - 5.5 * scale, py - 14 * scale, 11 * scale, 10 * scale, 3 * scale);
        ctx.fill();

        // Number
        ctx.fillStyle = '#0b1221';
        ctx.font = `800 ${Math.round(7.5 * scale)}px Manrope, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(p.num), px, py - 6.5 * scale);

        // Head
        ctx.fillStyle = p.team === 'home' ? '#8d5524' : '#c68642';
        ctx.beginPath();
        ctx.arc(px, py - 17.5 * scale, 4.2 * scale, 0, Math.PI * 2);
        ctx.fill();

        // Shot power bar under player
        if (isCtrl && m.chargingShot) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(px - 14, py + 8, 28, 4);
          ctx.fillStyle = m.shotCharge > 0.75 ? '#ef4444' : '#facc15';
          ctx.fillRect(px - 14, py + 8, 28 * m.shotCharge, 4);
        }
      }

      // 4. Ball Trail, Shadow & 3D Arc
      for (let i = 0; i < m.trail.length; i++) {
        const tp = project(m.trail[i].x, m.trail[i].y);
        ctx.fillStyle = `rgba(255, 255, 255, ${(i / m.trail.length) * 0.25})`;
        ctx.beginPath();
        ctx.arc(tp.px, tp.py - m.trail[i].z * 0.9, 3.5 * tp.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      const bp = project(m.ball.x, m.ball.y);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(bp.px, bp.py + 2, 5.5 * bp.scale, 2.8 * bp.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bp.px, bp.py - m.ball.z * 0.9, 5.5 * bp.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Confetti
      for (const c of m.confetti) {
        c.x += c.vx;
        c.y += c.vy;
        c.life -= 1;
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, 4, 4);
      }
      m.confetti = m.confetti.filter((c) => c.life > 0);

      // 5. EA FC Broadcast Scorebug (Top-Left)
      ctx.fillStyle = 'rgba(11, 18, 33, 0.88)';
      ctx.beginPath();
      ctx.roundRect(12, 10, 178, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.fillRect(14, 13, 4, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 11px Manrope, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${hallCode}  ${m.homeScore} - ${m.awayScore}  RIV`, 24, 26);
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'right';
      ctx.fillText(`00:${String(m.seconds).padStart(2, '0')}`, 182, 26);

      // 6. Pitch Mini-Radar (Bottom-Left)
      const rx = 12;
      const ry = H - 56;
      const rw = 82;
      const rh = 46;
      ctx.fillStyle = 'rgba(11, 18, 33, 0.78)';
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 4);
      ctx.fill();
      ctx.stroke();
      for (const p of m.players) {
        ctx.fillStyle = p.team === 'home' ? '#10b981' : '#eab308';
        ctx.beginPath();
        ctx.arc(rx + (p.x / W) * rw, ry + (p.y / H) * rh, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rx + (m.ball.x / W) * rw, ry + (m.ball.y / H) * rh, 2, 0, Math.PI * 2);
      ctx.fill();

      // 7. Active Player Nameplate & Stamina (Bottom-Right)
      const ctrl = m.players.find((p) => p.id === m.controlledId);
      if (ctrl) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.85)';
        ctx.beginPath();
        ctx.roundRect(W - 140, H - 36, 128, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10px Manrope, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`#${ctrl.num} ${ctrl.name}`, W - 132, H - 22);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(W - 132, H - 16, 112, 3);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(W - 132, H - 16, (112 * ctrl.stamina) / 100, 3);
      }

      // Goal Flash / Pre-match Overlay
      if (m.goalFlash > 0) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.78)';
        ctx.fillRect(0, H / 2 - 30, W, 60);
        ctx.fillStyle = '#facc15';
        ctx.font = '800 24px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.goalText, W / 2, H / 2 + 8);
      } else if (!m.playing) {
        ctx.fillStyle = 'rgba(11, 18, 33, 0.68)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 18px Bricolage Grotesque, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DEAN’S CUP · 2.5D BROADCAST EDITION', W / 2, H / 2 - 6);
        ctx.fillStyle = '#facc15';
        ctx.font = '600 11px Manrope, sans-serif';
        ctx.fillText('WASD: Dribble · Shift: Sprint · E: Pass · Hold Space: Power Shot', W / 2, H / 2 + 16);
      }

      ctx.restore();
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
            Dean’s Cup Stadium · 2.5D Broadcast Match
          </h3>
          <p className="text-xs text-slate-400">{banner}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((v) => !v)}
            aria-label={muted ? 'Unmute stadium audio' : 'Mute stadium audio'}
            className="rounded-lg border border-border bg-background p-1.5 text-slate-300 hover:text-primary"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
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
      </div>

      <canvas ref={canvasRef} className="w-full rounded-xl border border-border shadow-lg" />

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
            onMouseDown={() => {
              if (matchRef.current.playing) matchRef.current.chargingShot = true;
            }}
            onMouseUp={() => {
              if (matchRef.current.playing && matchRef.current.chargingShot) {
                fireShot(Math.max(0.4, matchRef.current.shotCharge));
              }
            }}
            onTouchStart={() => {
              if (matchRef.current.playing) matchRef.current.chargingShot = true;
            }}
            onTouchEnd={() => {
              if (matchRef.current.playing && matchRef.current.chargingShot) {
                fireShot(Math.max(0.4, matchRef.current.shotCharge));
              }
            }}
            className="rounded-xl bg-secondary px-4 py-2 text-xs font-bold text-secondary-foreground hover:brightness-105"
          >
            Hold Shoot (Space)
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
