ALTER TABLE public.posts ADD COLUMN views integer NOT NULL DEFAULT 0;

CREATE TABLE public.follows (
  follower_id uuid NOT NULL DEFAULT auth.uid(),
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);
GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY follows_public ON public.follows FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY follow_someone ON public.follows FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
CREATE POLICY unfollow ON public.follows FOR DELETE TO authenticated USING (follower_id = auth.uid());
CREATE INDEX follows_following_idx ON public.follows (following_id);

CREATE TABLE public.post_likes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT ON public.post_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_likes TO authenticated;
GRANT ALL ON public.post_likes TO service_role;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY likes_public ON public.post_likes FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.status = 'published'));
CREATE POLICY like_post ON public.post_likes FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.status = 'published'));
CREATE POLICY unlike_post ON public.post_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.record_post_view(post uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  UPDATE public.posts SET views = views + 1 WHERE id = post AND status = 'published';
$$;
REVOKE ALL ON FUNCTION public.record_post_view(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_post_view(uuid) TO anon, authenticated;

-- Public student profile card: only non-sensitive fields.
CREATE OR REPLACE FUNCTION public.student_profile(student uuid)
RETURNS TABLE(id uuid, display_name text, faculty text, department text, level text, avatar_url text,
  followers bigint, following bigint, stories bigint, likes bigint, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.id, p.display_name, p.faculty, p.department, p.level, p.avatar_url,
    (SELECT count(*) FROM public.follows f WHERE f.following_id = p.id),
    (SELECT count(*) FROM public.follows f WHERE f.follower_id = p.id),
    (SELECT count(*) FROM public.posts s WHERE s.author_id = p.id AND s.status = 'published'),
    (SELECT count(*) FROM public.post_likes l JOIN public.posts s ON s.id = l.post_id WHERE s.author_id = p.id AND s.status = 'published'),
    (SELECT coalesce(sum(s.views),0) FROM public.posts s WHERE s.author_id = p.id AND s.status = 'published')
  FROM public.profiles p WHERE p.id = student;
$$;
REVOKE ALL ON FUNCTION public.student_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_profile(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.student_names(user_ids uuid[]) RETURNS TABLE(id uuid, display_name text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.id, p.display_name, p.avatar_url FROM public.profiles p WHERE p.id = ANY(user_ids) LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.student_names(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_names(uuid[]) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_new_follower() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, title, body, link)
  SELECT NEW.following_id, 'New follower', coalesce(p.display_name,'A student') || ' started following you.', '/students/' || NEW.follower_id
  FROM public.profiles p WHERE p.id = NEW.follower_id;
  RETURN NEW;
END $$;
CREATE TRIGGER follows_notify AFTER INSERT ON public.follows FOR EACH ROW EXECUTE FUNCTION public.notify_new_follower();

CREATE OR REPLACE FUNCTION public.notify_post_like() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.notifications(user_id, title, body, link)
  SELECT s.author_id, 'New like', coalesce(p.display_name,'A student') || ' liked "' || s.title || '".', '/stories/' || s.id
  FROM public.posts s LEFT JOIN public.profiles p ON p.id = NEW.user_id
  WHERE s.id = NEW.post_id AND s.author_id <> NEW.user_id;
  RETURN NEW;
END $$;
CREATE TRIGGER post_likes_notify AFTER INSERT ON public.post_likes FOR EACH ROW EXECUTE FUNCTION public.notify_post_like();