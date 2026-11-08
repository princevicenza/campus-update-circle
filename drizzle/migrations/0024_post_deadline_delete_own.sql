ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS deadline timestamptz;
CREATE OR REPLACE FUNCTION public.delete_my_post(post uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.posts WHERE id = post AND author_id = auth.uid()) THEN
    RAISE EXCEPTION 'You can only delete your own posts';
  END IF;
  DELETE FROM public.comments WHERE post_id = post;
  DELETE FROM public.post_likes WHERE post_id = post;
  DELETE FROM public.saved_items WHERE item_id = post::text;
  DELETE FROM public.posts WHERE id = post;
END $$;
REVOKE ALL ON FUNCTION public.delete_my_post(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_post(uuid) TO authenticated;