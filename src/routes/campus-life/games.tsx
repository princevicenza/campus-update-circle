import { createFileRoute } from '@tanstack/react-router';
import { Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  Campus2048,
  MoremiFlyGame,
  ShuttleDodgeGame,
} from '@/components/campus-life/games/ArcadeGames';
import {
  AyoOloponGame,
  WhotVisualGame,
} from '@/components/campus-life/games/HostelGames';
import { HostelChessGame } from '@/components/campus-life/games/HostelChess';
import { ThreeFootballMatch } from '@/components/campus-life/games/ThreeFootball';
import { ThreePenaltyShootout } from '@/components/campus-life/games/ThreePenalty';
import { ThreeTableTennis } from '@/components/campus-life/games/ThreeTableTennis';
import { useCampusLife } from '@/lib/campus-life/store';

export const Route = createFileRoute('/campus-life/games')({
  component: CampusLifeGamesPage,
});

type GameTab = 'Arcade' | 'Sports' | 'Hostel Games';

function CampusLifeGamesPage() {
  const [tab, setTab] = useState<GameTab>('Arcade');
  const { best2048, penaltyWins, recordGameWin } = useCampusLife();

  const tabs: GameTab[] = ['Arcade', 'Sports', 'Hostel Games'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary">
            <Gamepad2 className="size-3.5" />
            Games Hub
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Play on campus
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Best 2048: {best2048} · Shootout wins: {penaltyWins} · Every win awards +₦PC 200 &amp; +6 Clout
          </p>
        </div>

        <div className="flex gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={
                tab === t
                  ? 'rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground'
                  : 'rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10'
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Arcade' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Campus2048
            onScoreMilestone={(s) => {
              recordGameWin('2048', s);
              toast.success('2048 milestone! +₦PC 200 & +6 Clout');
            }}
          />
          <div className="space-y-6">
            <ShuttleDodgeGame
              onReward={(dist) => {
                recordGameWin('2048', dist);
                toast.success('Shuttle Dodge 120m+! +₦PC 200 & +6 Clout');
              }}
            />
            <MoremiFlyGame
              onReward={(gates) => {
                recordGameWin('2048', gates * 20);
                toast.success('Moremi Fly 5+ gates! +₦PC 200 & +6 Clout');
              }}
            />
          </div>
        </div>
      )}

      {tab === 'Sports' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <ThreeFootballMatch
            onWin={() => {
              recordGameWin('penalty');
              toast.success('Won Dean’s Cup 3D Match! +₦PC 200 & +6 Clout');
            }}
          />
          <ThreeTableTennis
            onWin={() => {
              recordGameWin('tennis');
              toast.success('Won 3D Table Tennis! +₦PC 200 & +6 Clout');
            }}
          />
          <ThreePenaltyShootout
            onWin={() => {
              recordGameWin('penalty');
              toast.success('Penalty Shootout won! +₦PC 200 & +6 Clout');
            }}
          />
        </div>
      )}

      {tab === 'Hostel Games' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <WhotVisualGame
            onWin={() => {
              recordGameWin('hostel');
              toast.success('Whot! victory! +₦PC 200 & +6 Clout');
            }}
          />
          <AyoOloponGame
            onWin={() => {
              recordGameWin('hostel');
              toast.success('Ayò Olọ́pọ́n victory! +₦PC 200 & +6 Clout');
            }}
          />
          <HostelChessGame
            onWin={() => {
              recordGameWin('hostel');
              toast.success('Hostel Chess victory! +₦PC 200 & +6 Clout');
            }}
          />
        </div>
      )}
    </div>
  );
}
