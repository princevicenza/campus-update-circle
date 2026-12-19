import { Link, createFileRoute } from '@tanstack/react-router';
import { CheckCircle2, MapPin, Store } from 'lucide-react';
import { BUKA_SECTIONS } from '@/lib/market/data';
import { useMarket } from '@/lib/market/store';
import { pageHead } from '@/lib/campus/queries';

export const Route = createFileRoute('/market/buka')({
  head: () =>
    pageHead(
      'New Buka Directory — Room by room | Campulse Market',
      'Walkable directory of all 34 spots across New Buka Block A, Big Bar, Block B, Block C, and Car Wash.',
    ),
  component: BukaDirectoryPage,
});

function BukaDirectoryPage() {
  const { shops } = useMarket();

  const totalSpots = BUKA_SECTIONS.reduce((sum, s) => sum + s.spots.length, 0);
  const occupiedCount = BUKA_SECTIONS.reduce(
    (sum, sec) =>
      sum + sec.spots.filter((spot) => shops.some((shop) => shop.bukaSpotId === spot.id)).length,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">
            New Buka Directory
          </p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">New Buka, room by room</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {occupiedCount} of {totalSpots} spots occupied · listed in the order you walk it
          </p>
        </div>
        <Link
          to="/market/map"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary hover:underline"
        >
          <MapPin className="size-3.5" />
          View on Campus Map →
        </Link>
      </div>

      <div className="space-y-6">
        {BUKA_SECTIONS.map((sec) => (
          <section
            key={sec.section}
            className="rounded-2xl border border-border bg-card p-5 shadow-2xs"
          >
            <div className="mb-4 flex flex-col justify-between gap-1 border-b border-border pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-extrabold">{sec.title}</h2>
                <p className="text-xs text-muted-foreground">Known for: {sec.knownFor}</p>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                {sec.spots.length} {sec.spots.length === 1 ? 'spot' : 'rooms'}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {sec.spots.map((spot) => {
                const occupant = shops.find((s) => s.bukaSpotId === spot.id);
                return (
                  <div
                    key={spot.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                      occupant
                        ? 'border-secondary/40 bg-secondary/5'
                        : 'border-border bg-background/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">{spot.label}</span>
                        {occupant ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-bold text-secondary">
                            <CheckCircle2 className="size-3" />
                            Occupied
                          </span>
                        ) : (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            Vacant
                          </span>
                        )}
                      </div>

                      {occupant ? (
                        <div className="mt-2">
                          <p className="text-sm font-bold leading-snug">{occupant.name}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {occupant.category}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Available for student or campus vendors.
                        </p>
                      )}
                    </div>

                    <div className="mt-3 pt-2">
                      {occupant ? (
                        <Link
                          to="/market"
                          className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
                        >
                          <Store className="size-3.5" />
                          Browse shop →
                        </Link>
                      ) : (
                        <Link
                          to="/market/vendor"
                          search={{ block: spot.blockParam, room: spot.roomParam }}
                          className="inline-flex items-center rounded-lg border border-secondary/40 bg-secondary/10 px-2.5 py-1 text-xs font-bold text-secondary transition hover:bg-secondary hover:text-secondary-foreground"
                        >
                          Claim
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
