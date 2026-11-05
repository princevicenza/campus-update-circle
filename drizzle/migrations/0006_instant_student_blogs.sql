GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT SELECT, INSERT ON public.comments TO authenticated;
CREATE POLICY publish_own_blog ON public.posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND category = 'Blog' AND status = 'published' AND sponsored = false);
CREATE POLICY delete_own_blog ON public.posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() AND category = 'Blog');
CREATE POLICY blog_comments_instant ON public.comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND status = 'published' AND EXISTS (
    SELECT 1 FROM public.posts p WHERE p.id = comments.post_id AND p.status = 'published' AND p.category = 'Blog'));