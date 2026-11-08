DROP POLICY IF EXISTS "newsletter_interest" ON public.newsletter_signups;
CREATE POLICY "newsletter_interest" ON public.newsletter_signups FOR INSERT TO anon, authenticated
WITH CHECK (length(email) BETWEEN 5 AND 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
DROP POLICY IF EXISTS "room_directory" ON public.rooms;
CREATE POLICY "room_directory" ON public.rooms FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.rooms FROM anon;