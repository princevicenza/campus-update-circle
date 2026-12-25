import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CAMPUS_LANDMARKS, type CampusLandmark } from '@/lib/campus-life/data';
import type { StudentAvatar } from '@/lib/campus-life/store';

interface ThreeCampusWalkProps {
  playerPos: { x: number; y: number };
  avatar: StudentAvatar;
  activeLandmark: CampusLandmark | null;
  errandTargetId?: string | null;
  onMoveTo: (x: number, y: number) => void;
  onVisitLandmark: (landmarkId: string) => void;
  onTalkNpc?: () => void;
  onHailKorope?: () => void;
}

const WORLD_SPAN = 90; // -45 .. +45
const toWorld = (pct: number) => ((pct - 50) / 100) * WORLD_SPAN;
const toPct = (w: number) => (w / WORLD_SPAN) * 100 + 50;

const OUTFIT_HEX: Record<StudentAvatar['outfit'], string> = {
  'Dept polo': '#10b981',
  'Ankara native': '#eab308',
  'Lab coat': '#f8fafc',
  'Union blazer': '#1e3a8a',
};

function makeTextSprite(text: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(11, 18, 33, 0.86)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 40, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(5.4, 1.35, 1);
  return sprite;
}

const NPC_PATHS = [
  { pts: [{ x: 18, y: 28 }, { x: 34, y: 52 }, { x: 48, y: 28 }], shirt: '#38bdf8', speed: 0.0022 },
  { pts: [{ x: 24, y: 46 }, { x: 38, y: 66 }, { x: 34, y: 52 }], shirt: '#f43f5e', speed: 0.0019 },
  { pts: [{ x: 48, y: 28 }, { x: 66, y: 48 }, { x: 54, y: 44 }], shirt: '#a855f7', speed: 0.0021 },
  { pts: [{ x: 64, y: 68 }, { x: 54, y: 44 }, { x: 78, y: 34 }], shirt: '#10b981', speed: 0.002 },
  { pts: [{ x: 12, y: 84 }, { x: 34, y: 52 }, { x: 42, y: 38 }], shirt: '#f59e0b', speed: 0.0023 },
];

export function ThreeCampusWalk({
  playerPos,
  avatar,
  activeLandmark,
  errandTargetId,
  onMoveTo,
  onVisitLandmark,
  onTalkNpc,
  onHailKorope,
}: ThreeCampusWalkProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef(playerPos);
  const smoothRef = useRef(playerPos);
  const avatarRef = useRef(avatar);
  const errandRef = useRef(errandTargetId ?? null);
  const activeRef = useRef(activeLandmark?.id ?? null);

  const callbacksRef = useRef({ onMoveTo, onVisitLandmark, onTalkNpc, onHailKorope });
  callbacksRef.current = { onMoveTo, onVisitLandmark, onTalkNpc, onHailKorope };

  useEffect(() => {
    targetRef.current = playerPos;
  }, [playerPos]);

  useEffect(() => {
    avatarRef.current = avatar;
  }, [avatar]);

  useEffect(() => {
    errandRef.current = errandTargetId ?? null;
  }, [errandTargetId]);

  useEffect(() => {
    activeRef.current = activeLandmark?.id ?? null;
  }, [activeLandmark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091322');
    scene.fog = new THREE.Fog('#091322', 45, 115);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 160);
    camera.position.set(toWorld(playerPos.x), 20, toWorld(playerPos.y) + 22);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));
    const sun = new THREE.DirectionalLight(0xffffff, 1.3);
    sun.position.set(28, 46, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -50;
    sun.shadow.camera.right = 50;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -50;
    scene.add(sun);

    // 3D Green Campus Terrain
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData = { kind: 'ground' };
    scene.add(ground);

    // Paved Campus Roads
    const roadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const addRoad = (x1: number, y1: number, x2: number, y2: number, w = 2.6) => {
      const wx1 = toWorld(x1);
      const wz1 = toWorld(y1);
      const wx2 = toWorld(x2);
      const wz2 = toWorld(y2);
      const len = Math.hypot(wx2 - wx1, wz2 - wz1);
      const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, len), roadMat);
      road.position.set((wx1 + wx2) / 2, 0.03, (wz1 + wz2) / 2);
      road.rotation.y = Math.atan2(wx2 - wx1, wz2 - wz1);
      road.receiveShadow = true;
      scene.add(road);
    };
    addRoad(12, 84, 34, 52);
    addRoad(34, 52, 42, 38);
    addRoad(42, 38, 78, 34);
    addRoad(24, 46, 34, 52);
    addRoad(34, 52, 54, 44);
    addRoad(54, 44, 64, 68);
    addRoad(48, 28, 54, 44, 1.4);
    addRoad(54, 44, 66, 48, 1.4);

    // 3D Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f' });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });
    for (const [tx, ty] of [
      [8, 15], [15, 62], [22, 76], [36, 14], [60, 18], [72, 20],
      [88, 52], [82, 78], [52, 82], [30, 86], [74, 60], [10, 42],
    ]) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.8, 7), trunkMat);
      trunk.position.y = 0.9;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 10), leafMat);
      crown.position.y = 2.4;
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(toWorld(tx), 0, toWorld(ty));
      scene.add(tree);
    }

    // 3D Landmark Buildings + Beacon Rings
    const landmarkBeacons: Record<string, THREE.Mesh> = {};
    const clickableObjects: THREE.Object3D[] = [ground];

    for (const lm of CAMPUS_LANDMARKS) {
      const grp = new THREE.Group();
      grp.position.set(toWorld(lm.x), 0, toWorld(lm.y));

      const color =
        lm.kind === 'food'
          ? '#ea580c'
          : lm.kind === 'hall'
            ? '#2563eb'
            : lm.kind === 'academic'
              ? '#eab308'
              : lm.kind === 'gate'
                ? '#10b981'
                : lm.kind === 'sports'
                  ? '#059669'
                  : '#8b5cf6';

      const bHeight =
        lm.id === 'senate-building' ? 5.2 : lm.id === 'sports-complex' ? 0.4 : 2.8;
      const bWidth = lm.id === 'sports-complex' ? 6.5 : 3.8;
      const bDepth = lm.id === 'sports-complex' ? 4.2 : 3.0;

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(bWidth, bHeight, bDepth),
        new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
      );
      box.position.y = bHeight / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      box.userData = { kind: 'landmark', id: lm.id };
      grp.add(box);
      clickableObjects.push(box);

      if (lm.id === 'oduduwa-hall') {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 }),
        );
        dome.position.y = bHeight;
        grp.add(dome);
      }

      const beacon = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 2.85, 24),
        new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
      );
      beacon.rotation.x = -Math.PI / 2;
      beacon.position.y = 0.08;
      beacon.visible = false;
      grp.add(beacon);
      landmarkBeacons[lm.id] = beacon;

      const labelSprite = makeTextSprite(lm.shortName);
      labelSprite.position.set(0, bHeight + 1.8, 0);
      grp.add(labelSprite);

      scene.add(grp);
    }

    // 3D Korope Shuttles
    const shuttles: THREE.Group[] = [];
    for (let i = 0; i < 2; i++) {
      const van = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.1, 3.0),
        new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 }),
      );
      body.position.y = 0.75;
      body.castShadow = true;
      body.userData = { kind: 'korope' };
      clickableObjects.push(body);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.35, 2.2),
        new THREE.MeshStandardMaterial({ color: '#1e293b' }),
      );
      roof.position.y = 1.45;
      van.add(body, roof);
      scene.add(van);
      shuttles.push(van);
    }

    // 3D NPC Students
    const npcs = NPC_PATHS.map((np, idx) => {
      const grp = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.85, 0.4),
        new THREE.MeshStandardMaterial({ color: np.shirt }),
      );
      torso.position.y = 1.05;
      torso.castShadow = true;
      torso.userData = { kind: 'npc' };
      clickableObjects.push(torso);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 10, 10),
        new THREE.MeshStandardMaterial({ color: '#8d5524' }),
      );
      head.position.y = 1.72;
      grp.add(torso, head);
      scene.add(grp);
      return { ...np, seg: 0, prog: idx * 0.2, grp };
    });

    // 3D Player Avatar
    const playerGrp = new THREE.Group();
    const pTorsoMat = new THREE.MeshStandardMaterial({ color: OUTFIT_HEX[avatarRef.current.outfit] });
    const pTorso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), pTorsoMat);
    pTorso.position.y = 1.2;
    pTorso.castShadow = true;
    const pHeadMat = new THREE.MeshStandardMaterial({ color: avatarRef.current.skinTone });
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), pHeadMat);
    pHead.position.y = 2.0;
    pHead.castShadow = true;
    const legGeo = new THREE.BoxGeometry(0.26, 0.7, 0.28);
    const legMat = new THREE.MeshStandardMaterial({ color: '#0f172a' });
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.2, 0.35, 0);
    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(0.2, 0.35, 0);
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 24),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.y = 0.05;

    // 3D Headwear meshes toggled dynamically by avatar.headwear
    const beretMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: '#dc2626' }),
    );
    beretMesh.position.set(0.05, 2.34, 0);
    beretMesh.rotation.z = -0.15;

    const hijabMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#0d9488' }),
    );
    hijabMesh.position.set(0, 2.04, -0.04);

    const dreadsMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.38, 0.56),
      new THREE.MeshStandardMaterial({ color: '#18181b' }),
    );
    dreadsMesh.position.set(0, 2.12, -0.08);

    playerGrp.add(pTorso, pHead, legL, legR, pRing, beretMesh, hijabMesh, dreadsMesh);
    scene.add(playerGrp);

    // Raycaster for 3D Click Interaction + Drag-Orbit & Scroll-Zoom
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let camYaw = 0;
    let camDist = 24;
    let camHeight = 18;
    let dragging = false;
    let dragMoved = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const deltaX = e.clientX - lastX;
      if (Math.abs(deltaX) > 3) dragMoved = true;
      camYaw -= deltaX * 0.008;
      lastX = e.clientX;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDist = Math.max(12, Math.min(38, camDist + e.deltaY * 0.015));
      camHeight = Math.max(10, Math.min(30, camHeight + e.deltaY * 0.012));
    };

    const onCanvasClick = (e: MouseEvent) => {
      if (dragMoved) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableObjects, false);
      if (hits.length === 0) return;

      const first = hits[0];
      const data = first.object.userData;
      if (data.kind === 'korope') {
        callbacksRef.current.onHailKorope?.();
      } else if (data.kind === 'npc') {
        callbacksRef.current.onTalkNpc?.();
      } else if (data.kind === 'landmark' && typeof data.id === 'string') {
        callbacksRef.current.onVisitLandmark(data.id);
      } else if (data.kind === 'ground') {
        const nx = Math.max(6, Math.min(94, toPct(first.point.x)));
        const ny = Math.max(8, Math.min(92, toPct(first.point.z)));
        callbacksRef.current.onMoveTo(nx, ny);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('click', onCanvasClick);

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth || 640;
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
    });
    ro.observe(container);

    const roadPts = [
      { x: 12, y: 84 },
      { x: 34, y: 52 },
      { x: 42, y: 38 },
      { x: 78, y: 34 },
    ];
    let t = 0;
    let rafId = 0;

    const loop = () => {
      t += 0.016;

      // Smooth player interpolation
      const dx = targetRef.current.x - smoothRef.current.x;
      const dy = targetRef.current.y - smoothRef.current.y;
      const moving = Math.hypot(dx, dy) > 0.25;
      if (moving) {
        smoothRef.current = {
          x: smoothRef.current.x + dx * 0.14,
          y: smoothRef.current.y + dy * 0.14,
        };
        playerGrp.rotation.y = Math.atan2(dx, dy);
      } else {
        smoothRef.current = targetRef.current;
      }

      const px = toWorld(smoothRef.current.x);
      const pz = toWorld(smoothRef.current.y);
      playerGrp.position.set(px, 0, pz);
      const swing = moving ? Math.sin(t * 14) * 0.55 : 0;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;

      // Sync avatar colors & headwear
      pTorsoMat.color.set(OUTFIT_HEX[avatarRef.current.outfit]);
      pHeadMat.color.set(avatarRef.current.skinTone);
      beretMesh.visible = avatarRef.current.headwear === 'Beret';
      hijabMesh.visible = avatarRef.current.headwear === 'Hijab';
      dreadsMesh.visible = avatarRef.current.headwear === 'Dreads';

      // Update Beacons
      for (const [id, mesh] of Object.entries(landmarkBeacons)) {
        const isErrand = errandRef.current === id;
        const isActive = activeRef.current === id;
        mesh.visible = isErrand || isActive;
        if (mesh.visible) {
          (mesh.material as THREE.MeshBasicMaterial).color.set(isErrand ? '#10b981' : '#facc15');
          const s = 1 + Math.sin(t * 5) * 0.12;
          mesh.scale.set(s, s, 1);
        }
      }

      // Move Shuttles
      shuttles.forEach((van, idx) => {
        const p = (t * 0.1 + idx * 0.5) % 1;
        const scaled = p * (roadPts.length - 1);
        const seg = Math.min(roadPts.length - 2, Math.floor(scaled));
        const frac = scaled - seg;
        const sx = roadPts[seg].x + (roadPts[seg + 1].x - roadPts[seg].x) * frac;
        const sy = roadPts[seg].y + (roadPts[seg + 1].y - roadPts[seg].y) * frac;
        van.position.set(toWorld(sx), 0, toWorld(sy));
        van.rotation.y = Math.atan2(
          roadPts[seg + 1].x - roadPts[seg].x,
          roadPts[seg + 1].y - roadPts[seg].y,
        );
      });

      // Move NPCs
      for (const npc of npcs) {
        npc.prog += npc.speed;
        if (npc.prog >= 1) {
          npc.prog = 0;
          npc.seg = (npc.seg + 1) % npc.pts.length;
        }
        const a = npc.pts[npc.seg];
        const b = npc.pts[(npc.seg + 1) % npc.pts.length];
        const nx = a.x + (b.x - a.x) * npc.prog;
        const ny = a.y + (b.y - a.y) * npc.prog;
        npc.grp.position.set(toWorld(nx), 0, toWorld(ny));
        npc.grp.rotation.y = Math.atan2(b.x - a.x, b.y - a.y);
      }

      // Smooth 3D Chase + Orbit Camera
      const targetCamX = px + Math.sin(camYaw) * camDist;
      const targetCamZ = pz + Math.cos(camYaw) * camDist;
      camera.position.x += (targetCamX - camera.position.x) * 0.1;
      camera.position.y += (camHeight - camera.position.y) * 0.1;
      camera.position.z += (targetCamZ - camera.position.z) * 0.1;
      camera.lookAt(px, 1.2, pz);

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      ro.disconnect();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-[400px] w-full cursor-pointer overflow-hidden rounded-2xl border border-border bg-[#091322] shadow-inner"
      aria-label="3D Great Ife Campus Explorer"
    />
  );
}
