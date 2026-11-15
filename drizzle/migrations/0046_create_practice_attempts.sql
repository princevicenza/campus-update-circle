CREATE TABLE public.practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  department text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  course_code text NOT NULL,
  phase int NOT NULL DEFAULT 1 CHECK (phase BETWEEN 1 AND 4),
  score int NOT NULL CHECK (score >= 0),
  total int NOT NULL CHECK (total > 0 AND score <= total),
  percent int NOT NULL CHECK (percent BETWEEN 0 AND 100),
  grade text NOT NULL,
  grade_point numeric(2,1) NOT NULL,
  credit_units int NOT NULL DEFAULT 3 CHECK (credit_units BETWEEN 1 AND 12),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX practice_attempts_user_idx ON public.practice_attempts(user_id, course_code, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.practice_attempts TO authenticated;
GRANT ALL ON public.practice_attempts TO service_role;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own attempts read" ON public.practice_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own attempts insert" ON public.practice_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own attempts delete" ON public.practice_attempts FOR DELETE TO authenticated USING (auth.uid() = user_id);