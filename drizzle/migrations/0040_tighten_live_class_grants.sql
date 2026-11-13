REVOKE ALL ON public.live_sessions FROM anon;
REVOKE ALL ON public.live_session_questions FROM anon;
REVOKE ALL ON public.live_session_attendance FROM anon;

REVOKE ALL ON public.live_sessions FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_sessions TO authenticated;

REVOKE ALL ON public.live_session_questions FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.live_session_questions TO authenticated;

REVOKE ALL ON public.live_session_attendance FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON public.live_session_attendance TO authenticated;
