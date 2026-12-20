import { createFileRoute } from '@tanstack/react-router';
import { Bike, CheckCircle2, MapPin, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { RequireMarketAuth } from '@/components/market/RequireMarketAuth';
import { formatNaira } from '@/lib/market/data';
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

function RunnerDeskPage() {
  const { runnerJobs, claimRunnerJob, completeRunnerJob } = useMarket();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">
          Student Delivery Network
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Campus Runner Desk</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accept quick campus deliveries between New Buka, New Market, hostels, and lecture halls.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {runnerJobs.map((job) => (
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
            </div>

            <div className="mt-4 border-t border-border pt-3">
              {job.status === 'open' && (
                <button
                  type="button"
                  onClick={() => {
                    claimRunnerJob(job.id);
                    toast.success(`Claimed delivery ${job.orderId}. Head to ${job.pickupFrom}.`);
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
                    toast.success(`Delivered ${job.orderId}! ${formatNaira(job.fee)} added to Demo wallet.`);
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
        ))}
      </div>
    </div>
  );
}
