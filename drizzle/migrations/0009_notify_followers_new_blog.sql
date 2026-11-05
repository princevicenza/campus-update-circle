CREATE OR REPLACE FUNCTION public.notify_followers_new_blog() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.category = 'Blog' AND NEW.status = 'published' THEN
    INSERT INTO public.notifications(user_id, title, body, link)
    SELECT f.follower_id, 'New blog from ' || NEW.author_name, '"' || NEW.title || '"', '/stories/' || NEW.id
    FROM public.follows f WHERE f.following_id = NEW.author_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER posts_notify_followers_blog AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.notify_followers_new_blog();