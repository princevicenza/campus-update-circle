ALTER TABLE public.practice_attempts ADD COLUMN IF NOT EXISTS topic_stats jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE OR REPLACE FUNCTION public.practice_leaderboard(_course text)
RETURNS TABLE(name text, best int, is_me boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(NULLIF(split_part(p.display_name, ' ', 1), ''), 'Student') AS name, x.best, x.user_id = auth.uid()
  FROM (SELECT a.user_id, max(a.percent)::int AS best FROM public.practice_attempts a
        WHERE upper(regexp_replace(trim(a.course_code), '\s+', ' ', 'g')) = upper(regexp_replace(trim(_course), '\s+', ' ', 'g'))
          AND a.created_at > now() - interval '7 days' AND a.total >= 10
        GROUP BY a.user_id) x
  LEFT JOIN public.profiles p ON p.id = x.user_id
  WHERE auth.uid() IS NOT NULL
  ORDER BY x.best DESC LIMIT 10;
$$;
REVOKE ALL ON FUNCTION public.practice_leaderboard(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.practice_leaderboard(text) TO authenticated;