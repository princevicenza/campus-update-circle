import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export function ThreePenaltyShootout({ onWin }: { onWin: () => void }) {
  const halls = ['Awolowo Hall', 'Fajuyi Hall', 'Moremi Hall', 'Mozambique', 'Angola', 'ETF'];
  const [hall, setHall] = useState(halls[0]);
  const [kicks, setKicks] = useState<Array<'goal' | 'miss'>>([]);
  const [aiGoals, setAiGoals] = useState(0);
  const [lastPlay, setLastPlay] = useState('Pick Left, Center, or Right to strike!');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef({
    ball: { x: 0, y: 0.35, z: 7.5, tx: 0, ty: 0.35, tz: 7.5 },
    keeperX: 0,
    keeperTx: 0,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 480;
    const height = 250;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091120');

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 50);
    camera.position.set(0, 3.6, 13.5);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.3);
    sun.position.set(6, 14, 10);
    sun.castShadow = true;
    scene.add(sun);

    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 }),
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    // 3D Goal Frame & Net
    const postMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 10), postMat);
    postL.position.set(-3.8, 1.4, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 10), postMat);
    postR.position.set(3.8, 1.4, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.6, 10), postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.8, 0);
    const net = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 2.8, 1.6),
      new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.35 }),
    );
    net.position.set(0, 1.4, -0.8);
    scene.add(postL, postR, bar, net);

    // 3D Goalkeeper
    const keeper = new THREE.Group();
    const kBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.2, 0.5),
      new THREE.MeshStandardMaterial({ color: '#f97316' }),
    );
    kBody.position.y = 1.1;
    kBody.castShadow = true;
    const kHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#8d5524' }),
    );
    kHead.position.y = 1.95;
    keeper.add(kBody, kHead);
    scene.add(keeper);

    // 3D Ball
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }),
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth || 480;
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
    });
    ro.observe(container);

    let rafId = 0;
    const loop = () => {
      const a = animRef.current;
      a.ball.x += (a.ball.tx - a.ball.x) * 0.16;
      a.ball.y += (a.ball.ty - a.ball.y) * 0.16;
      a.ball.z += (a.ball.tz - a.ball.z) * 0.16;
      a.keeperX += (a.keeperTx - a.keeperX) * 0.18;

      ballMesh.position.set(a.ball.x, a.ball.y, a.ball.z);
      keeper.position.x = a.keeperX;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    };
  }, []);

  const goals = kicks.filter((k) => k === 'goal').length;

  function shoot(spot: 'Left' | 'Center' | 'Right') {
    if (kicks.length >= 5) return;
    const spots = ['Left', 'Center', 'Right'] as const;
    const keeper = spots[Math.floor(Math.random() * 3)];
    const xMap = { Left: -2.4, Center: 0, Right: 2.4 };

    animRef.current.ball = {
      x: 0,
      y: 0.35,
      z: 7.5,
      tx: xMap[spot],
      ty: 1.45,
      tz: -0.2,
    };
    animRef.current.keeperX = 0;
    animRef.current.keeperTx = xMap[keeper];

    const scored = spot !== keeper;
    const aiScored = Math.random() < 0.55;
    const nextKicks: Array<'goal' | 'miss'> = [...kicks, scored ? 'goal' : 'miss'];
    const nextGoals = nextKicks.filter((k) => k === 'goal').length;
    const nextAi = aiGoals + (aiScored ? 1 : 0);

    setKicks(nextKicks);
    setAiGoals(nextAi);
    setLastPlay(
      scored
        ? `GOAL! Top-corner ${spot} (keeper dove ${keeper}).`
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
            Dean’s Cup Penalty Shootout · 3D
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

      <div
        ref={mountRef}
        className="h-[250px] w-full overflow-hidden rounded-xl border border-border bg-[#091120]"
      />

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
              animRef.current.ball = { x: 0, y: 0.35, z: 7.5, tx: 0, ty: 0.35, tz: 7.5 };
              animRef.current.keeperTx = 0;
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
