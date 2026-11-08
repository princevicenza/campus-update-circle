DROP POLICY IF EXISTS "read notices" ON public.lecturer_notices;
CREATE POLICY "read notices" ON public.lecturer_notices FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "read handouts" ON public.lecturer_handouts;
CREATE POLICY "read handouts" ON public.lecturer_handouts FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.lecturer_notices FROM anon;
REVOKE SELECT ON public.lecturer_handouts FROM anon;