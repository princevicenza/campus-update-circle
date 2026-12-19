import { createFileRoute } from '@tanstack/react-router';
import { Lightbulb, MoonStar, PlugZap, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import { TDB_HUBS } from '@/lib/campus-life/data';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/tdb')({
  component: CampusLifeTdbPage,
});

function ScoreBar({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Lightbulb;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-3.5 text-primary" />
          {label}
        </span>
        <span className="font-bold text-white">{value}/5</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-secondary"
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
    </div>
  );
}

function CampusLifeTdbPage() {
  const { tdbUserRatings, rateTdbHub } = useCampusLife();

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
          <MoonStar className="size-3.5" />
          TDB Hubs
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Till Day Break study spots
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Compare lighting, crowd levels, and working sockets—and rate each spot (+2 Clout on your first rating).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {TDB_HUBS.map((hub) => {
          const userRating = tdbUserRatings[hub.id];
          const totalRatings = hub.baseRatings + (userRating ? 1 : 0);
          const avgStars = userRating
            ? ((hub.baseStars * hub.baseRatings + userRating) / totalRatings).toFixed(1)
            : hub.baseStars.toFixed(1);

          return (
            <article
              key={hub.id}
              className="rounded-2xl border border-border bg-card p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                    {hub.zone}
                  </span>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-white">
                    {hub.name}
                  </h2>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">
                  <Star className="size-3.5 fill-current" />
                  <span>{avgStars}</span>
                  <span className="text-[10px] font-normal text-slate-300">
                    ({totalRatings})
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">{hub.note}</p>

              <div className="space-y-2.5">
                <ScoreBar label="Lighting" value={hub.lighting} icon={Lightbulb} />
                <ScoreBar label="Quiet / Space" value={hub.crowd} icon={Users} />
                <ScoreBar label="Working sockets" value={hub.sockets} icon={PlugZap} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs text-slate-400">
                  {userRating ? `Your rating: ${userRating}/5` : 'Rate this TDB spot:'}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => {
                        rateTdbHub(hub.id, star);
                        toast.success(`Rated ${hub.name} ${star}/5!`);
                      }}
                      aria-label={`Rate ${hub.name} ${star} stars`}
                      className="rounded-md p-1 transition hover:bg-white/10"
                    >
                      <Star
                        className={`size-4 ${
                          (userRating ?? 0) >= star
                            ? 'fill-primary text-primary'
                            : 'text-slate-500'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
