DROP POLICY IF EXISTS follows_public ON public.follows;
CREATE POLICY follows_own ON public.follows FOR SELECT TO authenticated
  USING (follower_id = auth.uid() OR following_id = auth.uid());
REVOKE SELECT ON public.follows FROM anon;

DROP POLICY IF EXISTS read_role_permissions ON public.role_permissions;
CREATE POLICY read_role_permissions_signed_in ON public.role_permissions FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.role_permissions FROM anon;

DROP POLICY IF EXISTS "Ad creatives are public" ON storage.objects;