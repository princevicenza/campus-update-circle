DROP POLICY IF EXISTS read_role_permissions_signed_in ON public.role_permissions;
CREATE POLICY read_own_role_permissions ON public.role_permissions FOR SELECT TO authenticated
USING (public.is_admin() OR role IN (SELECT r.role FROM public.user_roles r WHERE r.user_id = auth.uid()));

DROP POLICY IF EXISTS avatars_public_read ON storage.objects;
CREATE POLICY avatars_signed_in_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can upload ad creatives" ON storage.objects;
CREATE POLICY ad_creatives_upload_own_folder ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'ad-creatives' AND (storage.foldername(name))[1] = (auth.uid())::text);