CREATE OR REPLACE FUNCTION public.edit_my_blog(post uuid, new_title text, new_body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF length(trim(new_title)) < 3 OR length(new_title) > 160 OR length(trim(new_body)) < 20 OR length(new_body) > 20000 THEN
    RAISE EXCEPTION 'Title must be 3-160 characters and the blog 20-20000 characters';
  END IF;
  UPDATE public.posts SET title = trim(new_title), body = trim(new_body), updated_at = now()
  WHERE id = post AND author_id = auth.uid() AND category = 'Blog';
  IF NOT FOUND THEN RAISE EXCEPTION 'You can only edit your own blog'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.delete_my_blog(post uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.posts WHERE id = post AND author_id = auth.uid() AND category = 'Blog') THEN
    RAISE EXCEPTION 'You can only delete your own blog';
  END IF;
  DELETE FROM public.comments WHERE post_id = post;
  DELETE FROM public.post_likes WHERE post_id = post;
  DELETE FROM public.saved_items WHERE item_id = post::text;
  DELETE FROM public.posts WHERE id = post;
END $$;

REVOKE ALL ON FUNCTION public.edit_my_blog(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_my_blog(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_my_blog(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_blog(uuid) TO authenticated;