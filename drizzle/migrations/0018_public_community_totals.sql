CREATE TABLE public.site_visits (
 session_id uuid PRIMARY KEY,
 started_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.site_visits TO service_role;
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.site_visits IS 'Anonymous browser visit deduplication only; contains no account IDs or visitor identities. Public access is through bounded aggregate RPCs.';
CREATE FUNCTION public.record_site_visit(visit_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
 INSERT INTO public.site_visits(session_id) VALUES (visit_id) ON CONFLICT (session_id) DO NOTHING;
$$;
REVOKE ALL ON FUNCTION public.record_site_visit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_site_visit(uuid) TO anon, authenticated, service_role;
CREATE FUNCTION public.community_totals()
RETURNS TABLE(total_visits bigint, registered_subscribers bigint, counting_since timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT (SELECT count(*) FROM public.site_visits),
        (SELECT count(*) FROM auth.users WHERE deleted_at IS NULL AND is_anonymous IS NOT TRUE),
        '2026-11-06T16:08:00Z'::timestamptz;
$$;
REVOKE ALL ON FUNCTION public.community_totals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_totals() TO anon, authenticated, service_role;