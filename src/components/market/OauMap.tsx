import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

export interface MapPinItem {
  id: string;
  label: string;
  lat: number;
  lng: number;
  badgeClassName: string;
}

const TILE_SIZE = 256;
const DEFAULT_CENTER = { lat: 7.5165, lng: 4.5210 };

function lngToWorldX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * TILE_SIZE * 2 ** zoom;
}

function latToWorldY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return (
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
    TILE_SIZE *
    2 ** zoom
  );
}

function worldXToLng(wx: number, zoom: number): number {
  return (wx / (TILE_SIZE * 2 ** zoom)) * 360 - 180;
}

function worldYToLat(wy: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * wy) / (TILE_SIZE * 2 ** zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

export function OauMap({
  pins,
  selectedId,
  onSelectPin,
  initialZoom = 15,
  heightClassName = 'h-[420px]',
}: {
  pins: MapPinItem[];
  selectedId?: string | null;
  onSelectPin: (id: string) => void;
  initialZoom?: number;
  heightClassName?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 800, height: 420 });
  const [zoom, setZoom] = useState(initialZoom);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startCenter: { lat: number; lng: number };
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      setSize({
        width: el.clientWidth || 800,
        height: el.clientHeight || 420,
      });
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const centerWX = lngToWorldX(center.lng, zoom);
  const centerWY = latToWorldY(center.lat, zoom);
  const topLeftX = centerWX - size.width / 2;
  const topLeftY = centerWY - size.height / 2;

  const minTileX = Math.floor(topLeftX / TILE_SIZE);
  const maxTileX = Math.floor((topLeftX + size.width) / TILE_SIZE);
  const minTileY = Math.floor(topLeftY / TILE_SIZE);
  const maxTileY = Math.floor((topLeftY + size.height) / TILE_SIZE);

  const tiles: Array<{ tx: number; ty: number; left: number; top: number }> = [];
  const maxTileIndex = 2 ** zoom - 1;
  for (let tx = minTileX; tx <= maxTileX; tx++) {
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty > maxTileIndex) continue;
      const wrappedTx = ((tx % (maxTileIndex + 1)) + (maxTileIndex + 1)) % (maxTileIndex + 1);
      tiles.push({
        tx: wrappedTx,
        ty,
        left: tx * TILE_SIZE - topLeftX,
        top: ty * TILE_SIZE - topLeftY,
      });
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startCenter: center,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag?.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
    const startWX = lngToWorldX(drag.startCenter.lng, zoom);
    const startWY = latToWorldY(drag.startCenter.lat, zoom);
    setCenter({
      lng: worldXToLng(startWX - dx, zoom),
      lat: worldYToLat(startWY - dy, zoom),
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.active) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  }

  function focusPin(pin: MapPinItem) {
    onSelectPin(pin.id);
    setCenter({ lat: pin.lat, lng: pin.lng });
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5 text-xs">
        <span className="font-semibold text-muted-foreground">
          Obafemi Awolowo University · Live OpenStreetMap (drag to pan)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(15, z - 1))}
            aria-label="Zoom out"
            className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="min-w-12 text-center font-bold">Z{zoom}</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
            aria-label="Zoom in"
            className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(initialZoom);
              setCenter(DEFAULT_CENTER);
            }}
            aria-label="Reset map to OAU center"
            title="Reset to OAU center"
            className="rounded-lg border border-border bg-card p-1 hover:bg-muted"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full select-none overflow-hidden bg-[#e8ece4] cursor-grab active:cursor-grabbing ${heightClassName}`}
      >
        {/* OSM Map Tiles */}
        {tiles.map((t) => (
          <img
            key={`${zoom}-${t.tx}-${t.ty}`}
            src={`https://tile.openstreetmap.org/${zoom}/${t.tx}/${t.ty}.png`}
            alt=""
            draggable={false}
            style={{
              left: `${t.left}px`,
              top: `${t.top}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
            }}
            className="pointer-events-none absolute max-w-none"
          />
        ))}

        {/* Interactive Landmark Pins (collision-aware to prevent label overlap) */}
        {(() => {
          const ordered = [...pins].sort((a, b) =>
            a.id === selectedId ? -1 : b.id === selectedId ? 1 : 0,
          );
          const placedLabels: Array<{ x: number; y: number }> = [];

          return ordered.map((pin) => {
            const px = lngToWorldX(pin.lng, zoom) - topLeftX;
            const py = latToWorldY(pin.lat, zoom) - topLeftY;
            if (px < -120 || px > size.width + 120 || py < -60 || py > size.height + 60) {
              return null;
            }
            const isSelected = selectedId === pin.id;
            const collides =
              !isSelected &&
              zoom < 17 &&
              placedLabels.some((p) => Math.abs(p.x - px) < 88 && Math.abs(p.y - py) < 26);

            if (!collides) {
              placedLabels.push({ x: px, y: py });
            }

            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => focusPin(pin)}
                title={pin.label}
                aria-label={pin.label}
                style={{ left: `${px}px`, top: `${py}px` }}
                className={
                  collides
                    ? `absolute -translate-x-1/2 -translate-y-1/2 size-3.5 rounded-full border-2 shadow-sm transition hover:z-20 hover:scale-125 ${pin.badgeClassName} z-10`
                    : `absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm transition hover:z-20 hover:scale-110 ${
                        pin.badgeClassName
                      } ${isSelected ? 'z-30 scale-110 ring-2 ring-secondary ring-offset-2' : 'z-20'}`
                }
              >
                {collides ? null : pin.label}
              </button>
            );
          });
        })()}

        {/* Attribution */}
        <div className="pointer-events-none absolute bottom-1.5 right-2 z-20 rounded bg-white/85 px-2 py-0.5 text-[10px] font-medium text-slate-700 shadow-2xs">
          © OpenStreetMap contributors
        </div>
      </div>
    </div>
  );
}
