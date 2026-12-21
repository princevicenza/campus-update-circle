-- Campulse Life live student & hall leaderboard
CREATE TABLE IF NOT EXISTS public.campus_life_scores (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  hall text NOT NULL DEFAULT 'Awolowo Hall',
  level integer NOT NULL DEFAULT 100,
  cgpa numeric(3,2) NOT NULL DEFAULT 3.50,
  clout integer NOT NULL DEFAULT 50,
  points integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.campus_life_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read campus life leaderboard" ON public.campus_life_scores;
CREATE POLICY "Public read campus life leaderboard"
  ON public.campus_life_scores
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users upsert own campus life score" ON public.campus_life_scores;
CREATE POLICY "Users upsert own campus life score"
  ON public.campus_life_scores
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
