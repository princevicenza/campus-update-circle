import { useEffect, useRef } from 'react';
import { CAMPUS_LANDMARKS, type CampusLandmark } from '@/lib/campus-life/data';
import type { StudentAvatar } from '@/lib/campus-life/store';

interface CampusWalkCanvasProps {
  playerPos: { x: number; y: number };
  avatar: StudentAvatar;
  activeLandmark: CampusLandmark | null;
  errandTargetId?: string | null;
  onMoveTo: (x: number, y: number) => void;
  onVisitLandmark: (landmarkId: string) => void;
  onTalkNpc?: () => void;
  onHailKorope?: () => void;
}

interface NpcWalker {
  id: number;
  waypoints: Array<{ x: number; y: number }>;
  segment: number;
  progress: number;
  speed: number;
  shirt: string;
  skin: string;
  bubble?: string;
}

const NPC_WALKERS: NpcWalker[] = [
  {
    id: 1,
    waypoints: [
      { x: 18, y: 28 },
      { x: 34, y: 52 },
      { x: 48, y: 28 },
    ],
    segment: 0,
    progress: 0.1,
    speed: 0.0022,
    shirt: '#38bdf8',
    skin: '#8d5524',
    bubble: '8 AM ETF!',
  },
  {
    id: 2,
    waypoints: [
      { x: 24, y: 46 },
      { x: 38, y: 66 },
      { x: 34, y: 52 },
    ],
    segment: 0,
    progress: 0.4,
    speed: 0.0018,
    shirt: '#f43f5e',
    skin: '#5c3317',
    bubble: 'Buka jollof!',
  },
  {
    id: 3,
    waypoints: [
      { x: 48, y: 28 },
      { x: 66, y: 48 },
      { x: 54, y: 44 },
    ],
    segment: 1,
    progress: 0.2,
    speed: 0.002,
    shirt: '#a855f7',
    skin: '#c68642',
    bubble: 'TDB later?',
  },
  {
    id: 4,
    waypoints: [
      { x: 64, y: 68 },
      { x: 54, y: 44 },
      { x: 78, y: 34 },
    ],
    segment: 0,
    progress: 0.6,
    speed: 0.0019,
    shirt: '#10b981',
    skin: '#8d5524',
  },
  {
    id: 5,
    waypoints: [
      { x: 12, y: 84 },
      { x: 34, y: 52 },
      { x: 42, y: 38 },
    ],
    segment: 0,
    progress: 0.3,
    speed: 0.0023,
    shirt: '#f59e0b',
    skin: '#e0ac69',
    bubble: 'Korope!',
  },
  {
    id: 6,
    waypoints: [
      { x: 28, y: 22 },
      { x: 42, y: 38 },
      { x: 66, y: 48 },
    ],
    segment: 1,
    progress: 0.7,
    speed: 0.0021,
    shirt: '#ec4899',
    skin: '#5c3317',
  },
];

const TREES = [
  { x: 8, y: 15 },
  { x: 15, y: 62 },
  { x: 22, y: 76 },
  { x: 36, y: 14 },
  { x: 60, y: 18 },
  { x: 72, y: 20 },
  { x: 88, y: 52 },
  { x: 82, y: 78 },
  { x: 52, y: 82 },
  { x: 30, y: 86 },
  { x: 74, y: 60 },
  { x: 10, y: 42 },
];

const OUTFIT_COLORS: Record<StudentAvatar['outfit'], string> = {
  'Dept polo': '#10b981',
  'Ankara native': '#eab308',
  'Lab coat': '#f8fafc',
  'Union blazer': '#1e3a8a',
};

function drawPerson(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  opts: {
    skin: string;
    shirt: string;
    headwear?: StudentAvatar['headwear'];
    walkPhase: number;
    isMoving: boolean;
    scale?: number;
    label?: string;
    bubble?: string;
    isPlayer?: boolean;
  },
) {
  const s = opts.scale ?? 1;
  const bob = opts.isMoving ? Math.abs(Math.sin(opts.walkPhase)) * 2.5 * s : 0;
  const swing = opts.isMoving ? Math.sin(opts.walkPhase) * 4 * s : 0;

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 6 * s, 7 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.isPlayer) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6 * s, 11 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Legs
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.2 * s, -1 * s - bob);
  ctx.lineTo(-2.2 * s + swing * 0.6, 5.5 * s);
  ctx.moveTo(2.2 * s, -1 * s - bob);
  ctx.lineTo(2.2 * s - swing * 0.6, 5.5 * s);
  ctx.stroke();

  // Torso / Outfit
  ctx.fillStyle = opts.shirt;
  ctx.beginPath();
  ctx.roundRect(-4.8 * s, -10 * s - bob, 9.6 * s, 9.5 * s, 3 * s);
  ctx.fill();

  // Arms
  ctx.strokeStyle = opts.skin;
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(-5 * s, -8.5 * s - bob);
  ctx.lineTo(-6.2 * s - swing * 0.5, -2.5 * s - bob);
  ctx.moveTo(5 * s, -8.5 * s - bob);
  ctx.lineTo(6.2 * s + swing * 0.5, -2.5 * s - bob);
  ctx.stroke();

  // Head
  ctx.fillStyle = opts.skin;
  ctx.beginPath();
  ctx.arc(0, -14.2 * s - bob, 4.4 * s, 0, Math.PI * 2);
  ctx.fill();

  // Headwear / Hair
  if (opts.headwear === 'Beret') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(0.6 * s, -17.8 * s - bob, 5.2 * s, 2.2 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.headwear === 'Hijab') {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(0, -14.2 * s - bob, 5.1 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
  } else if (opts.headwear === 'Dreads') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, -15.4 * s - bob, 4.6 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-4.6 * s, -15 * s - bob, 1.8 * s, 4.5 * s);
    ctx.fillRect(2.8 * s, -15 * s - bob, 1.8 * s, 4.5 * s);
  } else {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, -15.4 * s - bob, 4.2 * s, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Name label
  if (opts.label) {
    ctx.font = '700 10px Manrope, system-ui, sans-serif';
    const textW = ctx.measureText(opts.label).width;
    ctx.fillStyle = 'rgba(11, 18, 33, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-textW / 2 - 6, -32 * s - bob, textW + 12, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, 0, -22 * s - bob);
  }

  // NPC Speech Bubble
  if (opts.bubble) {
    ctx.font = '600 9px Manrope, system-ui, sans-serif';
    const bw = ctx.measureText(opts.bubble).width;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2 - 5, -31 * s - bob, bw + 10, 13, 5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(opts.bubble, 0, -22 * s - bob);
  }

  ctx.restore();
}

export function CampusWalkCanvas({
  playerPos,
  avatar,
  activeLandmark,
  errandTargetId,
  onMoveTo,
  onVisitLandmark,
  onTalkNpc,
  onHailKorope,
}: CampusWalkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef(playerPos);
  const smoothPosRef = useRef(playerPos);
  const avatarRef = useRef(avatar);
  const activeLandmarkRef = useRef(activeLandmark);
  const errandTargetRef = useRef(errandTargetId ?? null);
  const npcPositionsRef = useRef<Array<{ x: number; y: number }>>([]);
  const shuttlePositionsRef = useRef<Array<{ x: number; y: number }>>([]);

  useEffect(() => {
    targetRef.current = playerPos;
  }, [playerPos]);

  useEffect(() => {
    avatarRef.current = avatar;
  }, [avatar]);

  useEffect(() => {
    activeLandmarkRef.current = activeLandmark;
  }, [activeLandmark]);

  useEffect(() => {
    errandTargetRef.current = errandTargetId ?? null;
  }, [errandTargetId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 760;
    let height = 420;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Clone NPC state locally for smooth 60fps loop
    const npcs = NPC_WALKERS.map((n) => ({ ...n }));
    let t = 0;

    const frame = () => {
      t += 0.016;
      const toX = (pct: number) => (pct / 100) * width;
      const toY = (pct: number) => (pct / 100) * height;

      // Smoothly interpolate player position
      const dx = targetRef.current.x - smoothPosRef.current.x;
      const dy = targetRef.current.y - smoothPosRef.current.y;
      const dist = Math.hypot(dx, dy);
      const isMoving = dist > 0.25;
      if (isMoving) {
        smoothPosRef.current = {
          x: smoothPosRef.current.x + dx * 0.14,
          y: smoothPosRef.current.y + dy * 0.14,
        };
      } else {
        smoothPosRef.current = targetRef.current;
      }

      // 1. Lush campus grass background + subtle grid
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#0f2920');
      bgGrad.addColorStop(0.5, '#112536');
      bgGrad.addColorStop(1, '#0c1829');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft campus lawn patches
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      ctx.beginPath();
      ctx.ellipse(toX(48), toY(42), width * 0.26, height * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Campus Roads & Spider Walkways
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      // Main Gate -> SUB -> Senate -> Sports Complex
      ctx.moveTo(toX(12), toY(84));
      ctx.lineTo(toX(34), toY(52));
      ctx.lineTo(toX(42), toY(38));
      ctx.lineTo(toX(78), toY(34));
      // Cross avenue: New Buka -> SUB -> Oduduwa -> Mozambique
      ctx.moveTo(toX(24), toY(46));
      ctx.lineTo(toX(34), toY(52));
      ctx.lineTo(toX(54), toY(44));
      ctx.lineTo(toX(64), toY(68));
      ctx.stroke();

      // Road center dashes
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(toX(12), toY(84));
      ctx.lineTo(toX(34), toY(52));
      ctx.lineTo(toX(42), toY(38));
      ctx.lineTo(toX(78), toY(34));
      ctx.stroke();
      ctx.setLineDash([]);

      // Spider walkways
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(toX(48), toY(28));
      ctx.lineTo(toX(54), toY(44));
      ctx.lineTo(toX(66), toY(48));
      ctx.moveTo(toX(18), toY(28));
      ctx.lineTo(toX(28), toY(22));
      ctx.lineTo(toX(48), toY(28));
      ctx.stroke();

      // 3. Sports Complex Pitch
      ctx.save();
      ctx.translate(toX(78), toY(34));
      ctx.fillStyle = '#065f46';
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-24, -14, 48, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 4. Swaying Trees
      for (let i = 0; i < TREES.length; i++) {
        const tree = TREES[i];
        const tx = toX(tree.x);
        const ty = toY(tree.y);
        const sway = Math.sin(t * 1.8 + i) * 1.8;
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(tx + 2, ty + 7, 8, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx - 1.5, ty, 3, 7);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(tx + sway, ty - 3, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(tx + sway - 2, ty - 5, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. 2.5D Illustrated Campus Buildings
      const activeId = activeLandmarkRef.current?.id;
      for (const lm of CAMPUS_LANDMARKS) {
        const bx = toX(lm.x);
        const by = toY(lm.y);
        const isActive = lm.id === activeId;

        if (lm.kind !== 'sports') {
          const w = lm.id === 'oduduwa-hall' ? 34 : 28;
          const h = lm.id === 'senate-building' ? 24 : 18;
          const roofColor =
            lm.kind === 'food'
              ? '#ea580c'
              : lm.kind === 'hall'
                ? '#2563eb'
                : lm.kind === 'academic'
                  ? '#eab308'
                  : lm.kind === 'gate'
                    ? '#10b981'
                    : '#8b5cf6';

          // Building shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.roundRect(bx - w / 2 + 4, by - h / 2 + 5, w, h, 4);
          ctx.fill();

          // 2.5D wall base
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(bx - w / 2, by - h / 2, w, h, 4);
          ctx.fill();

          // 2.5D roof top
          ctx.fillStyle = roofColor;
          ctx.beginPath();
          ctx.roundRect(bx - w / 2, by - h / 2 - 5, w, h - 3, 4);
          ctx.fill();

          // Oduduwa Dome accent
          if (lm.id === 'oduduwa-hall') {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(bx, by - 5, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (isActive || lm.id === errandTargetRef.current) {
          const pulse = 18 + Math.sin(t * 5) * 3;
          ctx.strokeStyle =
            lm.id === errandTargetRef.current
              ? 'rgba(16, 185, 129, 0.95)'
              : 'rgba(250, 204, 21, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(bx, by, pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Building label pill
        ctx.font = '700 9.5px Manrope, system-ui, sans-serif';
        const lw = ctx.measureText(lm.shortName).width;
        ctx.fillStyle = isActive ? '#eab308' : 'rgba(11, 18, 33, 0.82)';
        ctx.beginPath();
        ctx.roundRect(bx - lw / 2 - 5, by + 13, lw + 10, 14, 5);
        ctx.fill();
        ctx.fillStyle = isActive ? '#0b1221' : '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.fillText(lm.shortName, bx, by + 23);
      }

      // 6. Animated Yellow Korope Shuttles cruising the Main Road
      const shuttleProgress1 = (t * 0.11) % 1;
      const shuttleProgress2 = (t * 0.09 + 0.52) % 1;
      const roadPts = [
        { x: 12, y: 84 },
        { x: 34, y: 52 },
        { x: 42, y: 38 },
        { x: 78, y: 34 },
      ];
      const sampleRoad = (p: number) => {
        const scaled = p * (roadPts.length - 1);
        const idx = Math.min(roadPts.length - 2, Math.floor(scaled));
        const frac = scaled - idx;
        return {
          x: roadPts[idx].x + (roadPts[idx + 1].x - roadPts[idx].x) * frac,
          y: roadPts[idx].y + (roadPts[idx + 1].y - roadPts[idx].y) * frac,
        };
      };

      const liveShuttles: Array<{ x: number; y: number }> = [];
      for (const sp of [shuttleProgress1, shuttleProgress2]) {
        const pos = sampleRoad(sp);
        liveShuttles.push(pos);
        const sx = toX(pos.x);
        const sy = toY(pos.y);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(-10, 2, 20, 8);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.roundRect(-10, -6, 20, 11, 3);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-6, -4, 5, 4);
        ctx.fillRect(1, -4, 5, 4);
        ctx.restore();
      }
      shuttlePositionsRef.current = liveShuttles;

      // 7. Animated NPC Students walking around campus
      const liveNpcs: Array<{ x: number; y: number }> = [];
      for (const npc of npcs) {
        npc.progress += npc.speed;
        if (npc.progress >= 1) {
          npc.progress = 0;
          npc.segment = (npc.segment + 1) % npc.waypoints.length;
        }
        const a = npc.waypoints[npc.segment];
        const b = npc.waypoints[(npc.segment + 1) % npc.waypoints.length];
        const nx = a.x + (b.x - a.x) * npc.progress;
        const ny = a.y + (b.y - a.y) * npc.progress;
        liveNpcs.push({ x: nx, y: ny });
        drawPerson(ctx, toX(nx), toY(ny), {
          skin: npc.skin,
          shirt: npc.shirt,
          walkPhase: t * 9 + npc.id,
          isMoving: true,
          scale: 0.85,
          bubble: Math.sin(t * 0.7 + npc.id * 2) > 0.45 ? npc.bubble : undefined,
        });
      }
      npcPositionsRef.current = liveNpcs;

      // 8. Player Avatar
      const av = avatarRef.current;
      drawPerson(
        ctx,
        toX(smoothPosRef.current.x),
        toY(smoothPosRef.current.y),
        {
          skin: av.skinTone,
          shirt: OUTFIT_COLORS[av.outfit],
          headwear: av.headwear,
          walkPhase: t * 12,
          isMoving,
          scale: 1.08,
          label: av.name.split(' ')[0] || 'You',
          isPlayer: true,
        },
      );

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    // 1. Check if clicked a Korope shuttle
    const hitShuttle = shuttlePositionsRef.current.some(
      (s) => Math.hypot(s.x - clickX, s.y - clickY) <= 4.5,
    );
    if (hitShuttle && onHailKorope) {
      onHailKorope();
      return;
    }

    // 2. Check if clicked a walking NPC student
    const hitNpc = npcPositionsRef.current.some(
      (n) => Math.hypot(n.x - clickX, n.y - clickY) <= 4.5,
    );
    if (hitNpc && onTalkNpc) {
      onTalkNpc();
      return;
    }

    // 3. If clicked directly on a landmark, visit it; otherwise walk there smoothly
    const hit = CAMPUS_LANDMARKS.find(
      (lm) => Math.hypot(lm.x - clickX, lm.y - clickY) <= 5.5,
    );
    if (hit) {
      onVisitLandmark(hit.id);
    } else {
      onMoveTo(Math.max(6, Math.min(94, clickX)), Math.max(8, Math.min(92, clickY)));
    }
  }

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      className="h-96 w-full cursor-pointer rounded-2xl border border-border shadow-inner"
      aria-label="Interactive 2.5D Great Ife campus map"
    />
  );
}
