ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS blog_section text NOT NULL DEFAULT '';
ALTER TABLE public.posts ADD CONSTRAINT posts_blog_section_check CHECK (blog_section IN ('', 'News', 'Opinion', 'Tech', 'Lifestyle'));

CREATE OR REPLACE FUNCTION public.edit_my_blog(post uuid, new_title text, new_body text, new_section text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF length(trim(new_title)) < 3 OR length(new_title) > 160 OR length(trim(new_body)) < 20 OR length(new_body) > 20000 THEN
    RAISE EXCEPTION 'Title must be 3-160 characters and the blog 20-20000 characters';
  END IF;
  IF new_section NOT IN ('News', 'Opinion', 'Tech', 'Lifestyle') THEN RAISE EXCEPTION 'Pick a blog section'; END IF;
  UPDATE public.posts SET title = trim(new_title), body = trim(new_body), blog_section = new_section, updated_at = now()
  WHERE id = post AND author_id = auth.uid() AND category = 'Blog';
  IF NOT FOUND THEN RAISE EXCEPTION 'You can only edit your own blog'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.edit_my_blog(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_my_blog(uuid, text, text, text) TO authenticated;