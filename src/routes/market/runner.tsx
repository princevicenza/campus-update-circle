import { useEffect, useRef, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Bike, CheckCircle2, MapPin, Navigation, Radio, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { CAMPUS_LANDMARKS, formatNaira } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/runner')({
  head: () =>
    pageHead(
      'Runner Desk — Campulse Market',
      'Earn delivery fees on campus by picking up orders from New Buka and New Market to hostels and faculties.',
    ),
  component: () => (
    <RequireMarketAuth>
      <RunnerDeskPage />
    </RequireMarketAuth>
  ),
});

const QUICK_CHECKPOINTS = CAMPUS_LANDMARKS.slice(0, 10);

function RunnerDeskPage() {
  const { runnerJobs, claimRunnerJob, updateRunnerLocation, completeRunnerJob } = useMarket();
  const [trackingJobId, setTrackingJobId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const hasClaimedJob = runnerJobs.find((j) => j.status === 'claimed');

  useEffect(() => {
    // Auto-start GPS tracking whenever a runner has an active claimed job
    if (hasClaimedJob && !trackingJobId) {
      setTrackingJobId(hasClaimedJob.id);
    }
  }, [hasClaimedJob, trackingJobId]);

  useEffect(() => {
    if (!trackingJobId || typeof navigator === 'undefined' || !navigator.geolocation) return;

    // Keep screen awake on supported mobile browsers while actively delivering
    let wakeLock: { release: () => Promise<void> } | null = null;
    if ('wakeLock' in navigator) {
      void (navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
        .request('screen')
        .then((wl) => {
          wakeLock = wl;
        })
        .catch(() => {
          // Ignore wakeLock rejection (e.g., low battery or unsupported browser)
        });
    }

    // Notify buyer & seller if runner switches apps or closes the tab
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden' && trackingJobId) {
        const current = runnerJobs.find((j) => j.id === trackingJobId);
        if (current && current.status === 'claimed') {
          updateRunnerLocation(trackingJobId, {
            lat: current.runnerLat ?? 7.5165,
            lng: current.runnerLng ?? 4.5218,
            checkpoint: 'Runner left app / screen locked',
          });
        }
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        updateRunnerLocation(trackingJobId, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          checkpoint: 'Live GPS',
        });
      },
      () => {
        toast.error('GPS signal unavailable. Tap a campus checkpoint so buyer & seller can trace you.');
        setTrackingJobId(null);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (wakeLock) void wakeLock.release().catch(() => {});
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [trackingJobId, updateRunnerLocation, runnerJobs]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Student Delivery Network
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Campus Runner Desk</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accept quick campus deliveries and share your live GPS or checkpoint so buyers and sellers
          can trace you.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {runnerJobs.map((job) => {
          const isTracking = trackingJobId === job.id;
          return (
            <article
              key={job.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary">
                    <Bike className="size-4 text-secondary" />
                    {job.orderId}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-xs font-extrabold text-secondary">
                    <Wallet className="size-3" />
                    {formatNaira(job.fee)}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold">{job.itemSummary}</h2>

                <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-amber-600" />
                    <span>
                      <strong className="text-foreground">Pickup:</strong> {job.pickupFrom}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-secondary" />
                    <span>
                      <strong className="text-foreground">Drop-off:</strong> {job.dropoffTo}
                    </span>
                  </p>
                </div>

                {job.status === 'claimed' && (
                  <div className="mt-4 space-y-2.5 rounded-xl border border-secondary/30 bg-secondary/5 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-secondary">
                        <Radio className={`size-3.5 ${isTracking ? 'animate-pulse' : ''}`} />
                        {job.runnerCheckpoint
                          ? `At: ${job.runnerCheckpoint}`
                          : 'Share location with buyer & seller'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isTracking) {
                            const lastLat = job.runnerLat ?? 7.5165;
                            const lastLng = job.runnerLng ?? 4.5218;
                            updateRunnerLocation(job.id, {
                              lat: lastLat,
                              lng: lastLng,
                              checkpoint: 'GPS Paused by Runner',
                            });
                            setTrackingJobId(null);
                            toast.warning('GPS paused — buyer & seller have been notified.');
                          } else {
                            setTrackingJobId(job.id);
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          isTracking
                            ? 'bg-amber-500/15 text-amber-700'
                            : 'bg-secondary text-secondary-foreground'
                        }`}
                      >
                        <Navigation className="size-3" />
                        {isTracking ? 'Pause GPS' : 'Resume Live GPS'}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_CHECKPOINTS.map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => {
                            updateRunnerLocation(job.id, {
                              lat: cp.lat,
                              lng: cp.lng,
                              checkpoint: cp.name.split(' (')[0],
                            });
                            toast.success(`Updated trace to ${cp.name.split(' (')[0]}.`);
                          }}
                          className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold hover:border-secondary"
                        >
                          {cp.name.split(' (')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-3">
                {job.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      claimRunnerJob(job.id);
                      setTrackingJobId(job.id);
                      toast.success(
                        `Claimed delivery ${job.orderId}. Live GPS started — head to ${job.pickupFrom}.`,
                      );
                    }}
                    className="w-full rounded-xl bg-secondary py-2 text-xs font-bold text-secondary-foreground hover:opacity-90"
                  >
                    Accept Delivery ({formatNaira(job.fee)})
                  </button>
                )}

                {job.status === 'claimed' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isTracking) setTrackingJobId(null);
                      completeRunnerJob(job.id);
                      toast.success(
                        `Delivered ${job.orderId}! ${formatNaira(job.fee)} added to Demo wallet.`,
                      );
                    }}
                    className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
                  >
                    Mark Delivered &amp; Collect {formatNaira(job.fee)}
                  </button>
                )}

                {job.status === 'delivered' && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                    <CheckCircle2 className="size-4" />
                    Delivered · Fee credited
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
