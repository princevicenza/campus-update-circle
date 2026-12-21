import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import {
  Bike,
  CheckCircle2,
  ExternalLink,
  Link2,
  MapPin,
  MessageCircle,
  Navigation,
  Radio,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import {
  CAMPUS_LANDMARKS,
  RUNNER_COMMISSION_PCT,
  formatNaira,
  type RunnerJob,
} from '@/lib/market/data';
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
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [liveLinks, setLiveLinks] = useState<Record<string, string>>({});
  const [preTrace, setPreTrace] = useState<
    Record<string, { lat: number; lng: number; checkpoint: string }>
  >({});

  function setJobTrace(
    job: RunnerJob,
    loc: { lat: number; lng: number; checkpoint: string },
  ) {
    if (job.status === 'open') {
      setPreTrace((prev) => ({ ...prev, [job.id]: loc }));
    } else {
      updateRunnerLocation(job.id, loc);
    }
  }

  function pingOnce(job: RunnerJob) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('GPS not supported on this device. Tap a campus checkpoint instead.');
      return;
    }
    setPingingId(job.id);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setJobTrace(job, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          checkpoint: 'GPS Ping',
        });
        setPingingId(null);
        toast.success('Location ready! Buyer & seller will see your live pin.');
      },
      () => {
        setPingingId(null);
        toast.error('Could not read GPS. Tap a campus checkpoint or paste a Google Maps link.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function saveLiveLink(job: RunnerJob) {
    const raw = (liveLinks[job.id] ?? '').trim();
    if (!raw.startsWith('https://')) {
      toast.error('Paste a valid https:// Google Maps or WhatsApp location link.');
      return;
    }
    const existing = preTrace[job.id];
    setJobTrace(job, {
      lat: existing?.lat ?? job.runnerLat ?? 7.5165,
      lng: existing?.lng ?? job.runnerLng ?? 4.5218,
      checkpoint: raw,
    });
    toast.success('Live Maps link attached!');
  }

  function handleAcceptWithTrace(job: RunnerJob) {
    const prepared = preTrace[job.id];
    const typedLink = (liveLinks[job.id] ?? '').trim();

    if (typedLink.startsWith('https://')) {
      claimRunnerJob(job.id, {
        lat: prepared?.lat ?? 7.5165,
        lng: prepared?.lng ?? 4.5218,
        checkpoint: typedLink,
      });
      toast.success(`Accepted ${job.orderId} with live Maps link active!`);
      return;
    }

    if (prepared) {
      claimRunnerJob(job.id, prepared);
      toast.success(`Accepted ${job.orderId} with tracking active (${prepared.checkpoint})!`);
      return;
    }

    // Auto-ping GPS once on accept so they never forget to turn on tracing
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setPingingId(job.id);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPingingId(null);
          claimRunnerJob(job.id, {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            checkpoint: 'Auto GPS at Accept',
          });
          toast.success(`Accepted ${job.orderId} — live trace turned on automatically!`);
        },
        () => {
          setPingingId(null);
          claimRunnerJob(job.id, {
            lat: 7.5165,
            lng: 4.5218,
            checkpoint: 'Accepted (Share WhatsApp/Maps link)',
          });
          toast.success(`Accepted ${job.orderId}. Tap WhatsApp Live or a checkpoint to update.`);
        },
        { enableHighAccuracy: true, timeout: 6000 },
      );
      return;
    }

    claimRunnerJob(job.id, {
      lat: 7.5165,
      lng: 4.5218,
      checkpoint: 'Accepted (Campus Center)',
    });
    toast.success(`Accepted ${job.orderId} with tracking active!`);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Student Delivery Network
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Campus Runner Desk</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tracking turns on before/at order acceptance so buyers and sellers can trace every
          pickup automatically — even with your phone locked via WhatsApp or Google Maps. Runner
          payouts shown are net after the {RUNNER_COMMISSION_PCT}% platform dispatch fee.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {runnerJobs.map((job) => {
          const whatsappText = encodeURIComponent(
            `Campulse Runner Update (${job.orderId}): Picking up from ${job.pickupFrom} → Heading to ${job.dropoffTo}. Sharing my WhatsApp Live Location now:`,
          );
          const currentTrace = job.status === 'open' ? preTrace[job.id] : undefined;
          const activeCheckpoint = currentTrace?.checkpoint ?? job.runnerCheckpoint;
          const hasSharedUrl = Boolean(activeCheckpoint?.startsWith('https://'));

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

                {/* Tracking Setup shown for BOTH open (pre-accept) and claimed jobs */}
                {job.status !== 'delivered' && (
                  <div className="mt-4 space-y-3 rounded-xl border border-secondary/30 bg-secondary/5 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-secondary">
                        <Radio className="size-3.5" />
                        {job.status === 'open'
                          ? 'Pre-Accept Trace (auto-starts on accept)'
                          : 'Live Tracking Active'}
                      </span>
                      {activeCheckpoint && (
                        <span className="truncate rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-bold text-secondary">
                          {hasSharedUrl ? 'Maps link ready ✓' : `${activeCheckpoint} ✓`}
                        </span>
                      )}
                    </div>

                    {/* WhatsApp Live Location + 1-tap GPS Ping */}
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://wa.me/?text=${whatsappText}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2.5 py-2 text-[11px] font-bold text-white transition hover:opacity-90"
                      >
                        <MessageCircle className="size-3.5" />
                        WhatsApp Live
                        <ExternalLink className="size-3" />
                      </a>

                      <button
                        type="button"
                        disabled={pingingId === job.id}
                        onClick={() => pingOnce(job)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-secondary/40 bg-card px-2.5 py-2 text-[11px] font-bold text-secondary hover:bg-secondary/10 disabled:opacity-60"
                      >
                        <Navigation className="size-3.5" />
                        {pingingId === job.id ? 'Pinging…' : 'Ping GPS Once'}
                      </button>
                    </div>

                    {/* Google Maps Live Location Link */}
                    <div className="flex gap-1.5">
                      <div className="relative flex-1">
                        <Link2 className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                        <input
                          type="url"
                          placeholder="Paste Google Maps live share link..."
                          value={
                            liveLinks[job.id] ?? (hasSharedUrl ? (activeCheckpoint ?? '') : '')
                          }
                          onChange={(e) =>
                            setLiveLinks((prev) => ({ ...prev, [job.id]: e.target.value }))
                          }
                          className="w-full rounded-lg border border-input bg-card py-1.5 pl-8 pr-2 text-[11px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveLiveLink(job)}
                        className="rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-primary-foreground"
                      >
                        Attach
                      </button>
                    </div>

                    {/* Quick Checkpoints */}
                    <div>
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">
                        Or tap your current checkpoint:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_CHECKPOINTS.map((cp) => (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() => {
                              const label = cp.name.split(' (')[0];
                              setJobTrace(job, {
                                lat: cp.lat,
                                lng: cp.lng,
                                checkpoint: label,
                              });
                              toast.success(`Checkpoint set to ${label}.`);
                            }}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                              activeCheckpoint === cp.name.split(' (')[0]
                                ? 'border-secondary bg-secondary text-secondary-foreground'
                                : 'border-border bg-card hover:border-secondary'
                            }`}
                          >
                            {cp.name.split(' (')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-3">
                {job.status === 'open' && (
                  <button
                    type="button"
                    disabled={pingingId === job.id}
                    onClick={() => handleAcceptWithTrace(job)}
                    className="w-full rounded-xl bg-secondary py-2.5 text-xs font-bold text-secondary-foreground hover:opacity-90 disabled:opacity-60"
                  >
                    {pingingId === job.id
                      ? 'Turning on trace…'
                      : `Accept Delivery & Start Trace (${formatNaira(job.fee)})`}
                  </button>
                )}

                {job.status === 'claimed' && (
                  <button
                    type="button"
                    onClick={() => {
                      completeRunnerJob(job.id);
                      setPreTrace((prev) => {
                        const next = { ...prev };
                        delete next[job.id];
                        return next;
                      });
                      setLiveLinks((prev) => {
                        const next = { ...prev };
                        delete next[job.id];
                        return next;
                      });
                      toast.success(
                        `Delivered ${job.orderId}! Tracking stopped automatically & ${formatNaira(
                          job.fee,
                        )} credited.`,
                      );
                    }}
                    className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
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
