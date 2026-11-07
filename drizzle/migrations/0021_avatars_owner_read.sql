DROP POLICY IF EXISTS avatars_signed_in_read ON storage.objects;
CREATE POLICY users_read_own_avatar ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);