ALTER TABLE public.posts ADD COLUMN image_url text NOT NULL DEFAULT '', ADD COLUMN link_url text NOT NULL DEFAULT '';
ALTER TABLE public.posts ADD CONSTRAINT posts_link_url_https CHECK (link_url = '' OR link_url ~* '^https?://');
ALTER TABLE public.posts ADD CONSTRAINT posts_image_url_path CHECK (image_url = '' OR image_url ~ '^[a-zA-Z0-9._/-]+$');
CREATE POLICY "upload_own_post_images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'post-images' AND (storage.foldername(name))[1] = auth.uid()::text);