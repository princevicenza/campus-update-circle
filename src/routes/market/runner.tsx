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
  Wallet,
} from 'lucide-react';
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
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [liveLinks, setLiveLinks] = useState<Record<string, string>>({});

  function pingOnce(jobId: string) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('GPS not supported on this device. Tap a campus checkpoint instead.');
      return;
    }
    setPingingId(jobId);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateRunnerLocation(jobId, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          checkpoint: 'GPS Ping',
        });
        setPingingId(null);
        toast.success('Location pinged! Buyer & seller can see your updated pin.');
      },
      () => {
        setPingingId(null);
        toast.error('Could not read GPS. Tap a campus checkpoint or share on WhatsApp.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function saveLiveLink(jobId: string, currentLat?: number, currentLng?: number) {
    const raw = (liveLinks[jobId] ?? '').trim();
    if (!raw.startsWith('https://')) {
      toast.error('Paste a valid https:// Google Maps or WhatsApp location link.');
      return;
    }
    updateRunnerLocation(jobId, {
      lat: currentLat ?? 7.5165,
      lng: currentLng ?? 4.5218,
      checkpoint: raw,
    });
    toast.success('Live Maps link shared with buyer & seller! You can lock your phone now.');
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Student Delivery Network
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Campus Runner Desk</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accept deliveries, share your live location via WhatsApp or Google Maps (zero battery
          drain), and lock your phone until handover.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {runnerJobs.map((job) => {
          const whatsappText = encodeURIComponent(
            `Campulse Runner Update (${job.orderId}): Picking up from ${job.pickupFrom} → Heading to ${job.dropoffTo}. Sharing my WhatsApp Live Location now:`,
          );
          const hasSharedUrl = Boolean(job.runnerCheckpoint?.startsWith('https://'));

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
                  <div className="mt-4 space-y-3 rounded-xl border border-secondary/30 bg-secondary/5 p-3.5">
                    <p className="text-[11px] font-bold text-secondary">
                      Battery-friendly tracking (no need to keep this tab open):
                    </p>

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
                        onClick={() => pingOnce(job.id)}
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
                            liveLinks[job.id] ?? (hasSharedUrl ? (job.runnerCheckpoint ?? '') : '')
                          }
                          onChange={(e) =>
                            setLiveLinks((prev) => ({ ...prev, [job.id]: e.target.value }))
                          }
                          className="w-full rounded-lg border border-input bg-card py-1.5 pl-8 pr-2 text-[11px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveLiveLink(job.id, job.runnerLat, job.runnerLng)}
                        className="rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-primary-foreground"
                      >
                        Share
                      </button>
                    </div>

                    {/* Quick Checkpoints */}
                    <div>
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">
                        Or tap a checkpoint:
                      </p>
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
                              toast.success(`Updated checkpoint to ${cp.name.split(' (')[0]}.`);
                            }}
                            className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold hover:border-secondary"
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
                    onClick={() => {
                      claimRunnerJob(job.id);
                      toast.success(
                        `Claimed ${job.orderId}. Share via WhatsApp or Google Maps and head to ${job.pickupFrom}.`,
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
