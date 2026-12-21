import { supabase } from '@/integrations/supabase/client';

export interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  hall: string;
  level: number;
  cgpa: number;
  clout: number;
  points: number;
}

const FALLBACK_ENTRIES: LeaderboardEntry[] = [
  { user_id: 'npc-1', display_name: 'Amaka C.', hall: 'Moremi Hall', level: 400, cgpa: 4.68, clout: 420, points: 1754 },
  { user_id: 'npc-2', display_name: 'Tunde B.', hall: 'Awolowo Hall', level: 300, cgpa: 4.35, clout: 510, points: 1759 },
  { user_id: 'npc-3', display_name: 'Segun M.', hall: 'Fajuyi Hall', level: 300, cgpa: 4.12, clout: 380, points: 1546 },
  { user_id: 'npc-4', display_name: 'Kemi O.', hall: 'Mozambique Hall', level: 200, cgpa: 4.44, clout: 290, points: 1498 },
];

export async function fetchCampusLifeLeaderboard(): Promise<{
  entries: LeaderboardEntry[];
  live: boolean;
}> {
  try {
    // Table may not be migrated yet in all environments; fail gracefully
    const { data, error } = await (supabase as unknown as {
      from: (t: string) => {
        select: (cols: string) => {
          order: (c: string, opts: { ascending: boolean }) => {
            limit: (n: number) => Promise<{ data: LeaderboardEntry[] | null; error: unknown }>;
          };
        };
      };
    })
      .from('campus_life_scores')
      .select('user_id, display_name, hall, level, cgpa, clout, points')
      .order('points', { ascending: false })
      .limit(10);

    if (!error && data && data.length > 0) {
      return { entries: data, live: true };
    }
  } catch {
    // Graceful fallback below
  }
  return { entries: FALLBACK_ENTRIES, live: false };
}

export async function syncCampusLifeScore(entry: LeaderboardEntry): Promise<boolean> {
  try {
    const { error } = await (supabase as unknown as {
      from: (t: string) => {
        upsert: (row: LeaderboardEntry) => Promise<{ error: unknown }>;
      };
    })
      .from('campus_life_scores')
      .upsert(entry);
    return !error;
  } catch {
    return false;
  }
}
