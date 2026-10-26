CREATE TABLE public.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  item_id text NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT '',
  remind_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_items TO authenticated;
GRANT ALL ON public.saved_items TO service_role;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_saved_read ON public.saved_items FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY own_saved_insert ON public.saved_items FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY own_saved_update ON public.saved_items FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY own_saved_delete ON public.saved_items FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  link text NOT NULL DEFAULT '',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_notifications_read ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY own_notifications_update ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY own_notifications_delete ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX notifications_user_idx ON public.notifications (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.notify_post_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('published','rejected') THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (NEW.author_id,
      CASE WHEN NEW.status = 'published' THEN 'Your story was published' ELSE 'Your submission was not published' END,
      NEW.title,
      CASE WHEN NEW.status = 'published' THEN '/stories/' || NEW.id ELSE '/portal' END);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER posts_notify_status AFTER UPDATE OF status ON public.posts FOR EACH ROW EXECUTE FUNCTION public.notify_post_status();

CREATE OR REPLACE FUNCTION public.notify_comment_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record;
BEGIN
  IF NEW.status = 'published' AND OLD.status IS DISTINCT FROM 'published' THEN
    SELECT id, title, author_id INTO p FROM public.posts WHERE id = NEW.post_id;
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (NEW.author_id, 'Your comment is live', p.title, '/stories/' || NEW.post_id);
    IF p.author_id IS NOT NULL AND p.author_id <> NEW.author_id THEN
      INSERT INTO public.notifications (user_id, title, body, link)
      VALUES (p.author_id, NEW.author_name || ' replied to your story', p.title, '/stories/' || NEW.post_id);
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER comments_notify_status AFTER UPDATE OF status ON public.comments FOR EACH ROW EXECUTE FUNCTION public.notify_comment_status();
REVOKE EXECUTE ON FUNCTION public.notify_post_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_comment_status() FROM PUBLIC, anon, authenticated;