import { useMemo, useState } from 'react';
import { Bike, MapPin, Radio } from 'lucide-react';
import { OauMap, type MapPinItem } from '@/components/market/OauMap';
import { CAMPUS_LANDMARKS, SAFE_ZONES, type RunnerJob } from '@/lib/market/data';

function resolveCoords(text: string): { lat: number; lng: number } | null {
  const lower = text.toLowerCase();
  const safe = SAFE_ZONES.find((z) => lower.includes(z.name.toLowerCase()));
  if (safe) return { lat: safe.lat, lng: safe.lng };
  const lm = CAMPUS_LANDMARKS.find(
    (l) =>
      lower.includes(l.name.split(' (')[0].toLowerCase()) ||
      lower.includes(l.id.replace('-', ' ')),
  );
  return lm ? { lat: lm.lat, lng: lm.lng } : null;
}

export function RunnerLiveTrace({ job }: { job: RunnerJob }) {
  const [selectedId, setSelectedId] = useState<string>('runner');

  const pins: MapPinItem[] = useMemo(() => {
    const list: MapPinItem[] = [];
    const pickupCoords = resolveCoords(job.pickupFrom) ?? { lat: 7.5138, lng: 4.5192 };
    const dropoffCoords = resolveCoords(job.dropoffTo) ?? { lat: 7.5162, lng: 4.5208 };

    list.push({
      id: 'pickup',
      label: `Pickup: ${job.pickupFrom.split('·')[0].trim()}`,
      lat: pickupCoords.lat,
      lng: pickupCoords.lng,
      badgeClassName: 'bg-amber-400 text-slate-950 border-amber-600',
    });

    list.push({
      id: 'dropoff',
      label: `Drop-off: ${job.dropoffTo}`,
      lat: dropoffCoords.lat,
      lng: dropoffCoords.lng,
      badgeClassName: 'bg-primary text-primary-foreground border-slate-900',
    });

    if (typeof job.runnerLat === 'number' && typeof job.runnerLng === 'number') {
      list.push({
        id: 'runner',
        label: `🚴 Runner${job.runnerCheckpoint ? ` (${job.runnerCheckpoint})` : ''}`,
        lat: job.runnerLat,
        lng: job.runnerLng,
        badgeClassName: 'bg-emerald-500 text-white border-emerald-700 animate-pulse',
      });
    }

    return list;
  }, [job]);

  const hasLiveGps = typeof job.runnerLat === 'number' && typeof job.runnerLng === 'number';
  const isPaused =
    job.runnerCheckpoint === 'GPS Paused by Runner' ||
    job.runnerCheckpoint === 'Runner left app / screen locked';
  const isStale =
    hasLiveGps &&
    job.runnerUpdatedAt &&
    Date.now() - new Date(job.runnerUpdatedAt).getTime() > 2 * 60 * 1000;

  return (
    <div className="mt-3 space-y-2 rounded-xl border border-secondary/30 bg-secondary/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-secondary">
          <Radio className={`size-3.5 ${hasLiveGps && !isPaused ? 'animate-pulse' : ''}`} />
          Live Runner Trace
        </span>
        <span
          className={`text-[11px] font-semibold ${
            isPaused || isStale ? 'text-amber-700' : 'text-muted-foreground'
          }`}
        >
          {isPaused
            ? `⚠️ Runner paused GPS · Last seen ${
                job.runnerUpdatedAt
                  ? new Date(job.runnerUpdatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'recently'
              }`
            : isStale
              ? `⚠️ Signal delayed · Last seen at ${job.runnerCheckpoint ?? 'campus'} (${new Date(
                  job.runnerUpdatedAt!,
                ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
              : hasLiveGps
                ? `${job.runnerCheckpoint ?? 'On the move'} · Updated ${
                    job.runnerUpdatedAt
                      ? new Date(job.runnerUpdatedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'just now'
                  }`
                : job.status === 'open'
                  ? 'Waiting for a Campus Runner to accept'
                  : 'Runner assigned — waiting for live GPS ping'}
        </span>
      </div>

      <OauMap
        pins={pins}
        selectedId={selectedId}
        onSelectPin={setSelectedId}
        initialZoom={16}
        heightClassName="h-52"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3 text-amber-600" />
          Pickup: {job.pickupFrom}
        </span>
        <span className="inline-flex items-center gap-1">
          <Bike className="size-3 text-secondary" />
          Drop-off: {job.dropoffTo}
        </span>
      </div>
    </div>
  );
}
