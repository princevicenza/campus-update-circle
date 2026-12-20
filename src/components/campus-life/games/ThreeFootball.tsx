import { Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface PlayerSim {
  id: string;
  team: 'home' | 'away';
  role: 'gk' | 'def' | 'mid' | 'fwd';
  num: number;
  name: string;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  vx: number;
  vz: number;
  stamina: number;
  mesh?: THREE.Group;
  leftLeg?: THREE.Mesh;
  rightLeg?: THREE.Mesh;
  ring?: THREE.Mesh;
}

const PITCH_W = 50; // x: -25 to +25
const PITCH_D = 30; // z: -15 to +15
const GOAL_HALF_Z = 4.2;
const GOAL_H = 2.6;

function createRoster(): PlayerSim[] {
  return [
    { id: 'h-gk', team: 'home', role: 'gk', num: 1, name: 'K. Balogun', x: -23, z: 0, homeX: -23, homeZ: 0, vx: 0, vz: 0, stamina: 100 },
    { id: 'h-def', team: 'home', role: 'def', num: 4, name: 'T. Adeyemi', x: -13, z: -5, homeX: -13, homeZ: -5, vx: 0, vz: 0, stamina: 100 },
    { id: 'h-mid', team: 'home', role: 'mid', num: 8, name: 'S. Okafor', x: -6, z: 5, homeX: -6, homeZ: 5, vx: 0, vz: 0, stamina: 100 },
    { id: 'h-fwd', team: 'home', role: 'fwd', num: 9, name: 'A. Ogunleye', x: -2.5, z: 0, homeX: -2.5, homeZ: 0, vx: 0, vz: 0, stamina: 100 },
    { id: 'a-gk', team: 'away', role: 'gk', num: 1, name: 'GK', x: 23, z: 0, homeX: 23, homeZ: 0, vx: 0, vz: 0, stamina: 100 },
    { id: 'a-def', team: 'away', role: 'def', num: 5, name: 'DEF', x: 13, z: 5, homeX: 13, homeZ: 5, vx: 0, vz: 0, stamina: 100 },
    { id: 'a-mid', team: 'away', role: 'mid', num: 6, name: 'MID', x: 6, z: -5, homeX: 6, homeZ: -5, vx: 0, vz: 0, stamina: 100 },
    { id: 'a-fwd', team: 'away', role: 'fwd', num: 10, name: 'FWD', x: 2.5, z: 0, homeX: 2.5, homeZ: 0, vx: 0, vz: 0, stamina: 100 },
  ];
}

function createPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 614;
  const ctx = c.getContext('2d')!;

  // Mowed grass stripes
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
    ctx.fillRect((c.width / stripes) * i, 0, c.width / stripes + 1, c.height);
  }

  // Crisp white pitch lines
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 20, c.width - 48, c.height - 40);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(c.width / 2, 20);
  ctx.lineTo(c.width / 2, c.height - 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c.width / 2, c.height / 2, 76, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty areas
  ctx.strokeRect(24, c.height / 2 - 140, 140, 280);
  ctx.strokeRect(c.width - 164, c.height / 2 - 140, 140, 280);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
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
      osc.frequency.setValueAtTime(2800, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.05, now + i * 0.06);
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

export function ThreeFootballMatch({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola'];
  const [hall, setHall] = useState(halls[0]);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({
    home: 0,
    away: 0,
    seconds: 60,
    playerName: '#9 A. Ogunleye',
    stamina: 100,
    charge: 0,
    goalText: '',
    radar: [] as Array<{ x: number; z: number; team: 'home' | 'away' }>,
    ballRadar: { x: 0, z: 0 },
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const hallRef = useRef(hall);
  hallRef.current = hall;

  const simRef = useRef({
    playing: false,
    players: createRoster(),
    controlledId: 'h-fwd',
    ball: { x: 0, y: 0.42, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null as string | null },
    homeScore: 0,
    awayScore: 0,
    goalFlash: 0,
    goalText: '',
    shotCharge: 0,
    chargingShot: false,
    seconds: 60,
    frameCount: 0,
  });

  const resetPositions = useCallback(() => {
    const s = simRef.current;
    for (const p of s.players) {
      p.x = p.homeX;
      p.z = p.homeZ;
      p.vx = 0;
      p.vz = 0;
    }
    s.controlledId = 'h-fwd';
    s.ball = { x: 0, y: 0.42, z: 0, vx: 0, vy: 0, vz: 0, ownerId: null };
    s.shotCharge = 0;
    s.chargingShot = false;
  }, []);

  const startMatch = useCallback(() => {
    const s = simRef.current;
    s.playing = true;
    s.homeScore = 0;
    s.awayScore = 0;
    s.seconds = 60;
    s.goalFlash = 0;
    s.goalText = '';
    resetPositions();
    setPlaying(true);
    playSfx('whistle', mutedRef.current);
  }, [resetPositions]);

  const doPass = useCallback(() => {
    const s = simRef.current;
    if (!s.playing) return;
    const owner = s.players.find((p) => p.id === s.ball.ownerId);
    if (!owner || owner.team !== 'home') {
      const homeOut = s.players.filter((p) => p.team === 'home' && p.role !== 'gk');
      homeOut.sort(
        (a, b) =>
          Math.hypot(a.x - s.ball.x, a.z - s.ball.z) -
          Math.hypot(b.x - s.ball.x, b.z - s.ball.z),
      );
      if (homeOut[0]) s.controlledId = homeOut[0].id;
      return;
    }
    const mates = s.players.filter((p) => p.team === 'home' && p.id !== owner.id);
    mates.sort((a, b) => b.x - a.x);
    const target = mates[0];
    if (!target) return;
    const ang = Math.atan2(target.z - owner.z, target.x - owner.x);
    s.ball.ownerId = null;
    s.ball.x = owner.x + Math.cos(ang) * 1.3;
    s.ball.z = owner.z + Math.sin(ang) * 1.3;
    s.ball.vx = Math.cos(ang) * 0.42;
    s.ball.vz = Math.sin(ang) * 0.42;
    s.ball.vy = 0.12;
    s.controlledId = target.id;
    playSfx('kick', mutedRef.current);
  }, []);

  const fireShot = useCallback((power = 0.65) => {
    const s = simRef.current;
    if (!s.playing) return;
    const owner = s.players.find((p) => p.id === s.ball.ownerId);
    if (!owner || owner.team !== 'home') return;
    const aimZ = (Math.random() - 0.5) * 5.2;
    const ang = Math.atan2(aimZ - owner.z, 24.5 - owner.x);
    const spd = 0.48 + power * 0.32;
    s.ball.ownerId = null;
    s.ball.x = owner.x + Math.cos(ang) * 1.3;
    s.ball.z = owner.z + Math.sin(ang) * 1.3;
    s.ball.vx = Math.cos(ang) * spd;
    s.ball.vz = Math.sin(ang) * spd;
    s.ball.vy = 0.16 + power * 0.18;
    s.shotCharge = 0;
    s.chargingShot = false;
    playSfx('kick', mutedRef.current);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' && simRef.current.playing) {
        e.preventDefault();
        simRef.current.chargingShot = true;
      } else if ((e.key === 'e' || e.key === 'E') && simRef.current.playing) {
        e.preventDefault();
        doPass();
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      keysRef.current[e.key.toLowerCase()] = false;
      if (e.key === ' ' && simRef.current.playing && simRef.current.chargingShot) {
        fireShot(Math.max(0.4, simRef.current.shotCharge));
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
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#08101e');
    scene.fog = new THREE.Fog('#08101e', 48, 95);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 150);
    camera.position.set(0, 22, 27);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Stadium Lights
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.65));
    const sun = new THREE.DirectionalLight(0xffffff, 1.35);
    sun.position.set(16, 32, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -22;
    scene.add(sun);

    // Stadium Base & 3D Grass Pitch
    const stadiumFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 56),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 }),
    );
    stadiumFloor.rotation.x = -Math.PI / 2;
    stadiumFloor.position.y = -0.04;
    scene.add(stadiumFloor);

    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_W, PITCH_D),
      new THREE.MeshStandardMaterial({ map: createPitchTexture(), roughness: 0.8 }),
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Stadium Stands (North, South) & Floodlight Towers
    const standMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const northStand = new THREE.Mesh(new THREE.BoxGeometry(56, 4.5, 6), standMat);
    northStand.position.set(0, 2.2, -19);
    scene.add(northStand);
    const adBoard = new THREE.Mesh(
      new THREE.BoxGeometry(50, 0.9, 0.4),
      new THREE.MeshStandardMaterial({ color: '#eab308' }),
    );
    adBoard.position.set(0, 0.45, -15.8);
    scene.add(adBoard);

    for (const [fx, fz] of [
      [-26, -16],
      [26, -16],
      [-26, 16],
      [26, 16],
    ]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.35, 13, 8),
        new THREE.MeshStandardMaterial({ color: '#64748b' }),
      );
      pole.position.set(fx, 6.5, fz);
      scene.add(pole);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.8, 0.8),
        new THREE.MeshBasicMaterial({ color: '#fef08a' }),
      );
      lamp.position.set(fx, 13, fz);
      scene.add(lamp);
    }

    // 3D Goalposts + Nets
    const buildGoal = (gx: number, dir: number) => {
      const gGroup = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.3, roughness: 0.3 });
      const postGeo = new THREE.CylinderGeometry(0.12, 0.12, GOAL_H, 10);
      const p1 = new THREE.Mesh(postGeo, postMat);
      p1.position.set(gx, GOAL_H / 2, -GOAL_HALF_Z);
      const p2 = new THREE.Mesh(postGeo, postMat);
      p2.position.set(gx, GOAL_H / 2, GOAL_HALF_Z);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, GOAL_HALF_Z * 2, 10), postMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, GOAL_H, 0);
      const net = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, GOAL_H, GOAL_HALF_Z * 2),
        new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.3 }),
      );
      net.position.set(gx + dir * 1.1, GOAL_H / 2, 0);
      gGroup.add(p1, p2, bar, net);
      scene.add(gGroup);
    };
    buildGoal(-24.2, -1);
    buildGoal(24.2, 1);

    // 3D Football
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }),
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    // 3D Articulated Players
    const sim = simRef.current;
    for (const p of sim.players) {
      const group = new THREE.Group();
      const jerseyColor =
        p.role === 'gk'
          ? p.team === 'home'
            ? '#38bdf8'
            : '#f43f5e'
          : p.team === 'home'
            ? '#10b981'
            : '#eab308';

      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.0, 0.5),
        new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.6 }),
      );
      torso.position.y = 1.25;
      torso.castShadow = true;

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 12),
        new THREE.MeshStandardMaterial({ color: p.team === 'home' ? '#8d5524' : '#c68642' }),
      );
      head.position.y = 2.05;
      head.castShadow = true;

      const legGeo = new THREE.BoxGeometry(0.28, 0.75, 0.3);
      const legMat = new THREE.MeshStandardMaterial({ color: '#0f172a' });
      const leftLeg = new THREE.Mesh(legGeo, legMat);
      leftLeg.position.set(-0.2, 0.38, 0);
      leftLeg.castShadow = true;
      const rightLeg = new THREE.Mesh(legGeo, legMat);
      rightLeg.position.set(0.2, 0.38, 0);
      rightLeg.castShadow = true;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.95, 24),
        new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      ring.visible = false;

      group.add(torso, head, leftLeg, rightLeg, ring);
      group.position.set(p.x, 0, p.z);
      scene.add(group);
      p.mesh = group;
      p.leftLeg = leftLeg;
      p.rightLeg = rightLeg;
      p.ring = ring;
    }

    const onResize = () => {
      const nw = container.clientWidth || 640;
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    const loop = () => {
      const s = simRef.current;
      s.frameCount += 1;

      if (s.chargingShot) {
        s.shotCharge = Math.min(1, s.shotCharge + 0.045);
      }

      if (s.playing) {
        if (s.frameCount % 60 === 0) {
          s.seconds -= 1;
          if (s.seconds <= 0) {
            s.playing = false;
            setPlaying(false);
            playSfx('whistle', mutedRef.current);
            if (s.homeScore > s.awayScore) onWin();
          }
        }

        if (s.goalFlash > 0) {
          s.goalFlash -= 1;
          if (s.goalFlash === 0) s.goalText = '';
        } else {
          const k = keysRef.current;
          const ctrl = s.players.find((p) => p.id === s.controlledId);
          if (ctrl) {
            const sprint = Boolean(k['shift']) && ctrl.stamina > 5 ? 1.48 : 1;
            let dx = 0;
            let dz = 0;
            if (k['arrowleft'] || k['a']) dx -= 1;
            if (k['arrowright'] || k['d']) dx += 1;
            if (k['arrowup'] || k['w']) dz -= 1;
            if (k['arrowdown'] || k['s']) dz += 1;
            const len = Math.hypot(dx, dz) || 1;
            if (dx !== 0 || dz !== 0) {
              ctrl.vx = (dx / len) * 0.21 * sprint;
              ctrl.vz = (dz / len) * 0.21 * sprint;
              ctrl.stamina =
                sprint > 1
                  ? Math.max(0, ctrl.stamina - 0.55)
                  : Math.min(100, ctrl.stamina + 0.2);
            } else {
              ctrl.vx *= 0.65;
              ctrl.vz *= 0.65;
              ctrl.stamina = Math.min(100, ctrl.stamina + 0.45);
            }
          }

          for (const p of s.players) {
            if (p.id === s.controlledId) continue;
            if (p.role === 'gk') {
              const tz = Math.max(-GOAL_HALF_Z + 0.6, Math.min(GOAL_HALF_Z - 0.6, s.ball.z));
              p.vz = (tz - p.z) * 0.08;
              p.vx = (p.homeX - p.x) * 0.08;
            } else if (p.team === 'away') {
              const db = Math.hypot(s.ball.x - p.x, s.ball.z - p.z);
              if (s.ball.ownerId === p.id) {
                const ang = Math.atan2(-p.z, -24 - p.x);
                p.vx = Math.cos(ang) * 0.16;
                p.vz = Math.sin(ang) * 0.16;
                if (p.x < -10 && Math.random() < 0.045) {
                  s.ball.ownerId = null;
                  s.ball.vx = Math.cos(ang) * 0.55;
                  s.ball.vz = Math.sin(ang) * 0.55 + (Math.random() - 0.5) * 0.12;
                  s.ball.vy = 0.2;
                  playSfx('kick', mutedRef.current);
                }
              } else if (db < 14) {
                const ang = Math.atan2(s.ball.z - p.z, s.ball.x - p.x);
                p.vx = Math.cos(ang) * 0.14;
                p.vz = Math.sin(ang) * 0.14;
              } else {
                p.vx = (p.homeX - p.x) * 0.03;
                p.vz = (p.homeZ - p.z) * 0.03;
              }
            } else {
              const pushX = s.ball.ownerId?.startsWith('h-') ? 6 : -1.5;
              p.vx = (p.homeX + pushX - p.x) * 0.04;
              p.vz = (p.homeZ - p.z) * 0.04;
            }
          }

          for (const p of s.players) {
            p.x = Math.max(-24, Math.min(24, p.x + p.vx));
            p.z = Math.max(-14, Math.min(14, p.z + p.vz));

            if (!s.ball.ownerId && s.ball.y < 1.2) {
              if (Math.hypot(p.x - s.ball.x, p.z - s.ball.z) < 1.1) {
                s.ball.ownerId = p.id;
                s.ball.y = 0.42;
                s.ball.vy = 0;
                if (p.team === 'home' && p.role !== 'gk') s.controlledId = p.id;
                if (p.role === 'gk') {
                  s.ball.ownerId = null;
                  s.ball.vx = p.team === 'home' ? 0.45 : -0.45;
                  s.ball.vz = (Math.random() - 0.5) * 0.2;
                  s.ball.vy = 0.22;
                  playSfx('kick', mutedRef.current);
                }
              }
            } else if (s.ball.ownerId && s.ball.ownerId !== p.id) {
              const owner = s.players.find((o) => o.id === s.ball.ownerId);
              if (owner && owner.team !== p.team) {
                if (Math.hypot(p.x - owner.x, p.z - owner.z) < 1.1 && Math.random() < 0.075) {
                  s.ball.ownerId = p.id;
                  if (p.team === 'home' && p.role !== 'gk') s.controlledId = p.id;
                }
              }
            }
          }

          if (s.ball.ownerId) {
            const owner = s.players.find((p) => p.id === s.ball.ownerId);
            if (owner) {
              const dir = owner.team === 'home' ? 1 : -1;
              s.ball.x = owner.x + (Math.abs(owner.vx) > 0.01 ? Math.sign(owner.vx) * 0.85 : dir * 0.85);
              s.ball.z = owner.z + owner.vz * 1.4;
              s.ball.y = 0.42;
            }
          } else {
            s.ball.x += s.ball.vx;
            s.ball.z += s.ball.vz;
            s.ball.y += s.ball.vy;
            if (s.ball.y > 0.42 || s.ball.vy > 0) s.ball.vy -= 0.016;
            if (s.ball.y <= 0.42) {
              s.ball.y = 0.42;
              s.ball.vy = Math.abs(s.ball.vy) > 0.06 ? -s.ball.vy * 0.45 : 0;
            }
            s.ball.vx *= 0.975;
            s.ball.vz *= 0.975;

            if (s.ball.z < -14.2 || s.ball.z > 14.2) {
              s.ball.vz *= -0.8;
              s.ball.z = Math.max(-14.2, Math.min(14.2, s.ball.z));
            }

            if (s.ball.x >= 24 && Math.abs(s.ball.z) <= GOAL_HALF_Z) {
              s.homeScore += 1;
              s.goalFlash = 70;
              s.goalText = `GOAL! ${hallRef.current.toUpperCase()}`;
              playSfx('goal', mutedRef.current);
              resetPositions();
            } else if (s.ball.x <= -24 && Math.abs(s.ball.z) <= GOAL_HALF_Z) {
              s.awayScore += 1;
              s.goalFlash = 70;
              s.goalText = 'RIVALS SCORE!';
              playSfx('whistle', mutedRef.current);
              resetPositions();
            } else if (s.ball.x < -24.2 || s.ball.x > 24.2) {
              s.ball.vx *= -0.75;
              s.ball.x = Math.max(-24.2, Math.min(24.2, s.ball.x));
            }
          }
        }
      }

      // Sync 3D meshes + animations
      for (const p of s.players) {
        if (!p.mesh) continue;
        p.mesh.position.set(p.x, 0, p.z);
        const spd = Math.hypot(p.vx, p.vz);
        if (spd > 0.02) {
          p.mesh.rotation.y = Math.atan2(p.vx, p.vz);
        }
        const swing = spd > 0.02 ? Math.sin(s.frameCount * 0.35) * 0.5 : 0;
        if (p.leftLeg && p.rightLeg) {
          p.leftLeg.rotation.x = swing;
          p.rightLeg.rotation.x = -swing;
        }
        if (p.ring) {
          p.ring.visible = s.playing && p.id === s.controlledId;
        }
      }

      ballMesh.position.set(s.ball.x, s.ball.y, s.ball.z);
      ballMesh.rotation.z -= s.ball.vx * 0.6;
      ballMesh.rotation.x += s.ball.vz * 0.6;

      // Dynamic Broadcast Camera tracking the ball
      const targetCamX = s.ball.x * 0.42;
      const targetCamZ = 24 + s.ball.z * 0.35;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;
      camera.lookAt(s.ball.x * 0.55, 0.5, s.ball.z * 0.4);

      renderer.render(scene, camera);

      if (s.frameCount % 3 === 0) {
        const ctrl = s.players.find((p) => p.id === s.controlledId);
        setHud({
          home: s.homeScore,
          away: s.awayScore,
          seconds: s.seconds,
          playerName: ctrl ? `#${ctrl.num} ${ctrl.name}` : '',
          stamina: Math.round(ctrl?.stamina ?? 100),
          charge: s.chargingShot ? s.shotCharge : 0,
          goalText: s.goalText,
          radar: s.players.map((p) => ({ x: p.x, z: p.z, team: p.team })),
          ballRadar: { x: s.ball.x, z: s.ball.z },
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    };
  }, [onWin, resetPositions]);

  const hallCode = hall.slice(0, 3).toUpperCase();

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Dean’s Cup Stadium · 3D WebGL Match
          </h3>
          <p className="text-xs text-slate-400">
            Real 3D pitch, floodlights, articulated players &amp; broadcast camera
          </p>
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

      {/* 3D Viewport + Broadcast HUD */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-[#08101e]">
        <div ref={mountRef} className="h-[360px] w-full" />

        {/* Scorebug (Top-Left) */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 rounded-lg bg-[#0b1221]/90 px-3 py-1.5 text-xs font-extrabold text-white shadow backdrop-blur">
          <span className="h-3.5 w-1 rounded bg-secondary" />
          <span>
            {hallCode} {hud.home} - {hud.away} RIV
          </span>
          <span className="text-primary tabular-nums">
            00:{String(hud.seconds).padStart(2, '0')}
          </span>
        </div>

        {/* Mini-Radar (Bottom-Left) */}
        <div className="pointer-events-none absolute bottom-3 left-3 h-12 w-20 rounded-md border border-white/25 bg-[#0b1221]/80">
          {hud.radar.map((p, i) => (
            <span
              key={i}
              style={{
                left: `${((p.x + 25) / 50) * 100}%`,
                top: `${((p.z + 15) / 30) * 100}%`,
              }}
              className={`absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                p.team === 'home' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          ))}
          <span
            style={{
              left: `${((hud.ballRadar.x + 25) / 50) * 100}%`,
              top: `${((hud.ballRadar.z + 15) / 30) * 100}%`,
            }}
            className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
          />
        </div>

        {/* Active Player Nameplate + Stamina + Power (Bottom-Right) */}
        <div className="pointer-events-none absolute bottom-3 right-3 w-36 rounded-lg bg-[#0b1221]/85 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur">
          <div className="flex justify-between">
            <span className="truncate">{hud.playerName}</span>
            <span className="text-secondary">{hud.stamina}%</span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded bg-slate-800">
            <div className="h-full bg-secondary" style={{ width: `${hud.stamina}%` }} />
          </div>
          {hud.charge > 0 && (
            <div className="mt-1 h-1 w-full overflow-hidden rounded bg-slate-800">
              <div className="h-full bg-primary" style={{ width: `${hud.charge * 100}%` }} />
            </div>
          )}
        </div>

        {/* Goal / Kickoff Overlay */}
        {hud.goalText ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[#0b1221]/80 py-3 text-center font-display text-2xl font-extrabold text-primary">
            {hud.goalText}
          </div>
        ) : !playing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b1221]/65 text-center px-4">
            <p className="font-display text-xl font-extrabold text-white">
              DEAN’S CUP · 3D STADIUM EDITION
            </p>
            <p className="mt-1 text-xs text-primary">
              WASD/Arrows: Dribble · Shift: Sprint · E: Pass · Hold Space: Power Shot
            </p>
            <button
              type="button"
              onClick={startMatch}
              className="mt-4 rounded-xl bg-primary px-6 py-2.5 text-xs font-extrabold text-primary-foreground shadow-lg hover:brightness-105"
            >
              Kick Off 3D Match
            </button>
          </div>
        ) : null}
      </div>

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
              onMouseDown={() => (keysRef.current[btn.k] = true)}
              onMouseUp={() => (keysRef.current[btn.k] = false)}
              onMouseLeave={() => (keysRef.current[btn.k] = false)}
              onTouchStart={() => (keysRef.current[btn.k] = true)}
              onTouchEnd={() => (keysRef.current[btn.k] = false)}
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
              if (simRef.current.playing) simRef.current.chargingShot = true;
            }}
            onMouseUp={() => {
              if (simRef.current.playing && simRef.current.chargingShot) {
                fireShot(Math.max(0.4, simRef.current.shotCharge));
              }
            }}
            onTouchStart={() => {
              if (simRef.current.playing) simRef.current.chargingShot = true;
            }}
            onTouchEnd={() => {
              if (simRef.current.playing && simRef.current.chargingShot) {
                fireShot(Math.max(0.4, simRef.current.shotCharge));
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
