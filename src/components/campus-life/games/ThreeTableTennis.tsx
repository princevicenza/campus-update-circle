import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const TABLE_W = 5.6;
const TABLE_L = 9.6;

export function ThreeTableTennis({ onWin }: { onWin: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [scores, setScores] = useState({ player: 0, ai: 0 });
  const [playing, setPlaying] = useState(false);

  const simRef = useRef({
    playing: false,
    playerX: 0,
    aiX: 0,
    ball: { x: 0, y: 0.7, z: 0, vx: 0.04, vy: 0.06, vz: 0.14 },
    pScore: 0,
    aScore: 0,
  });

  function startMatch() {
    const s = simRef.current;
    s.playing = true;
    s.pScore = 0;
    s.aScore = 0;
    s.ball = { x: 0, y: 0.85, z: 0, vx: 0.03, vy: 0.05, vz: 0.13 };
    setScores({ player: 0, ai: 0 });
    setPlaying(true);
  }

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 480;
    const height = 270;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091120');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, 4.4, 8.6);
    camera.lookAt(0, 0.4, -0.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.7));
    const spot = new THREE.DirectionalLight(0xffffff, 1.3);
    spot.position.set(4, 10, 5);
    spot.castShadow = true;
    scene.add(spot);

    // Room floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    scene.add(floor);

    // 3D Table Surface
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_W, 0.24, TABLE_L),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 }),
    );
    table.receiveShadow = true;
    scene.add(table);

    // White Table Lines
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.25, TABLE_L), lineMat);
    const borderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, TABLE_L), lineMat);
    borderLeft.position.x = -TABLE_W / 2 + 0.04;
    const borderRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, TABLE_L), lineMat);
    borderRight.position.x = TABLE_W / 2 - 0.04;
    scene.add(centerLine, borderLeft, borderRight);

    // 3D Net
    const net = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_W + 0.3, 0.42, 0.06),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', wireframe: true }),
    );
    net.position.set(0, 0.33, 0);
    scene.add(net);

    // 3D Paddles
    const makePaddle = (color: string) => {
      const grp = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.08, 20),
        new THREE.MeshStandardMaterial({ color, roughness: 0.4 }),
      );
      head.rotation.x = Math.PI / 2;
      head.castShadow = true;
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.45, 10),
        new THREE.MeshStandardMaterial({ color: '#b45309' }),
      );
      handle.position.y = -0.5;
      grp.add(head, handle);
      return grp;
    };

    const playerPaddle = makePaddle('#ef4444');
    playerPaddle.position.set(0, 0.55, TABLE_L / 2 - 0.25);
    const aiPaddle = makePaddle('#0f172a');
    aiPaddle.position.set(0, 0.55, -TABLE_L / 2 + 0.25);
    scene.add(playerPaddle, aiPaddle);

    // 3D Ping-Pong Ball
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25 }),
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    const onResize = () => {
      const nw = container.clientWidth || 480;
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    const loop = () => {
      const s = simRef.current;

      if (s.playing) {
        s.ball.x += s.ball.vx;
        s.ball.y += s.ball.vy;
        s.ball.z += s.ball.vz;
        s.ball.vy -= 0.0055; // gravity

        // Table bounce
        if (
          s.ball.y <= 0.26 &&
          s.ball.vy < 0 &&
          Math.abs(s.ball.x) <= TABLE_W / 2 &&
          Math.abs(s.ball.z) <= TABLE_L / 2
        ) {
          s.ball.y = 0.26;
          s.ball.vy = 0.115;
        }

        // AI paddle tracking
        s.aiX += (s.ball.x - s.aiX) * 0.085;
        s.aiX = Math.max(-TABLE_W / 2 + 0.45, Math.min(TABLE_W / 2 - 0.45, s.aiX));

        // Player paddle hit
        if (
          s.ball.vz > 0 &&
          s.ball.z >= TABLE_L / 2 - 0.45 &&
          s.ball.z <= TABLE_L / 2 + 0.2 &&
          Math.abs(s.ball.x - s.playerX) < 0.72
        ) {
          s.ball.vz = -Math.min(0.24, Math.abs(s.ball.vz) * 1.04);
          s.ball.vx = (s.ball.x - s.playerX) * 0.11;
          s.ball.vy = 0.11;
        }

        // AI paddle hit
        if (
          s.ball.vz < 0 &&
          s.ball.z <= -TABLE_L / 2 + 0.45 &&
          s.ball.z >= -TABLE_L / 2 - 0.2 &&
          Math.abs(s.ball.x - s.aiX) < 0.72
        ) {
          s.ball.vz = Math.min(0.24, Math.abs(s.ball.vz) * 1.03);
          s.ball.vx = (Math.random() - 0.5) * 0.09;
          s.ball.vy = 0.11;
        }

        // Point scored
        if (s.ball.z > TABLE_L / 2 + 1.2 || s.ball.y < -1.5) {
          if (s.ball.z > 0) s.aScore += 1;
          else s.pScore += 1;
          s.ball = {
            x: 0,
            y: 0.85,
            z: 0,
            vx: (Math.random() - 0.5) * 0.05,
            vy: 0.05,
            vz: s.ball.z > 0 ? -0.13 : 0.13,
          };
          setScores({ player: s.pScore, ai: s.aScore });
        } else if (s.ball.z < -TABLE_L / 2 - 1.2) {
          s.pScore += 1;
          s.ball = {
            x: 0,
            y: 0.85,
            z: 0,
            vx: (Math.random() - 0.5) * 0.05,
            vy: 0.05,
            vz: 0.13,
          };
          setScores({ player: s.pScore, ai: s.aScore });
        }

        if (s.pScore >= 7 || s.aScore >= 7) {
          s.playing = false;
          setPlaying(false);
          if (s.pScore >= 7) onWin();
        }
      }

      playerPaddle.position.x = s.playerX;
      aiPaddle.position.x = s.aiX;
      ballMesh.position.set(s.ball.x, s.ball.y, s.ball.z);

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    };
  }, [onWin]);

  function handlePointer(clientX: number) {
    const el = mountRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    simRef.current.playerX = Math.max(
      -TABLE_W / 2 + 0.45,
      Math.min(TABLE_W / 2 - 0.45, norm * (TABLE_W / 2)),
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Inter-Hall Table Tennis · 3D
          </h3>
          <p className="text-xs text-slate-400">Move mouse/finger left–right · First to 7</p>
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

      <div
        ref={mountRef}
        onMouseMove={(e) => handlePointer(e.clientX)}
        onTouchMove={(e) => {
          if (e.touches[0]) handlePointer(e.touches[0].clientX);
        }}
        className="h-[270px] w-full cursor-ew-resize overflow-hidden rounded-xl border border-border bg-[#091120]"
      />
      <button
        type="button"
        onClick={startMatch}
        className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground"
      >
        {playing ? 'Restart 3D Match' : 'Start 3D Match'}
      </button>
    </div>
  );
}
