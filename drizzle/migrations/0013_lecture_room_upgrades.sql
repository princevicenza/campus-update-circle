ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS privacy text NOT NULL DEFAULT 'public', ADD COLUMN IF NOT EXISTS require_approval boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS locked boolean NOT NULL DEFAULT false;
ALTER TABLE public.rooms ADD CONSTRAINT rooms_privacy_check CHECK (privacy IN ('public','private'));
ALTER TABLE public.room_members ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.room_members ADD CONSTRAINT room_members_status_check CHECK (status IN ('active','pending'));
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS file_path text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS file_name text NOT NULL DEFAULT '';

CREATE TABLE public.room_invites (room_id uuid PRIMARY KEY REFERENCES public.rooms(id) ON DELETE CASCADE, code text NOT NULL UNIQUE DEFAULT upper(substr(md5(gen_random_uuid()::text),1,8)), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.room_invites TO authenticated;
GRANT ALL ON public.room_invites TO service_role;
ALTER TABLE public.room_invites ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.room_owner(room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.rooms WHERE id=room AND owner_id=auth.uid()); $$;
CREATE OR REPLACE FUNCTION public.room_moderator(room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.room_owner(room) OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND (role IN ('admin','editor') OR (role IN ('class_rep','pro','senate','moderator') AND area=room::text))); $$;
CREATE OR REPLACE FUNCTION public.room_access(room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=room AND user_id=auth.uid() AND status='active'); $$;
CREATE OR REPLACE FUNCTION public.room_locked(room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT COALESCE((SELECT locked FROM public.rooms WHERE id=room),true); $$;

CREATE POLICY room_invites_owner ON public.room_invites FOR SELECT TO authenticated USING (public.room_moderator(room_id));

-- owner can edit room settings and delete
GRANT UPDATE, DELETE ON public.rooms TO authenticated;
CREATE POLICY owner_update_room ON public.rooms FOR UPDATE TO authenticated USING (owner_id=auth.uid()) WITH CHECK (owner_id=auth.uid());

-- memberships
DROP POLICY IF EXISTS join_room ON public.room_members;
CREATE POLICY join_public_room ON public.room_members FOR INSERT TO authenticated WITH CHECK (
  user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=room_id AND (
    r.owner_id=auth.uid() OR (r.privacy='public' AND NOT r.locked AND status = CASE WHEN r.require_approval THEN 'pending' ELSE 'active' END))));
GRANT UPDATE ON public.room_members TO authenticated;
CREATE POLICY owner_see_members ON public.room_members FOR SELECT TO authenticated USING (public.room_moderator(room_id));
CREATE POLICY owner_approve_members ON public.room_members FOR UPDATE TO authenticated USING (public.room_moderator(room_id)) WITH CHECK (public.room_moderator(room_id));
CREATE POLICY owner_remove_members ON public.room_members FOR DELETE TO authenticated USING (public.room_moderator(room_id));

-- messages: locked rooms only allow moderators; moderators may post pinned
DROP POLICY IF EXISTS write_room_messages ON public.messages;
CREATE POLICY write_room_messages ON public.messages FOR INSERT TO authenticated WITH CHECK (
  author_id=auth.uid() AND (public.room_moderator(room_id) OR (public.room_access(room_id) AND pinned=false AND NOT public.room_locked(room_id))));

CREATE OR REPLACE FUNCTION public.create_room_invite() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.room_invites(room_id) VALUES (NEW.id) ON CONFLICT DO NOTHING; RETURN NEW; END; $$;
CREATE TRIGGER rooms_create_invite AFTER INSERT ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.create_room_invite();
INSERT INTO public.room_invites(room_id) SELECT id FROM public.rooms ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.join_room_with_code(invite text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT rm.* INTO r FROM public.room_invites i JOIN public.rooms rm ON rm.id=i.room_id WHERE i.code=upper(trim(invite));
  IF NOT FOUND THEN RAISE EXCEPTION 'That invite code is not valid'; END IF;
  IF r.locked AND r.owner_id<>auth.uid() THEN RAISE EXCEPTION 'This class is locked'; END IF;
  INSERT INTO public.room_members(room_id,user_id,status) VALUES (r.id,auth.uid(),CASE WHEN r.require_approval THEN 'pending' ELSE 'active' END) ON CONFLICT DO NOTHING;
  RETURN r.id;
END; $$;
GRANT EXECUTE ON FUNCTION public.join_room_with_code(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.reset_room_invite(room uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c text := upper(substr(md5(gen_random_uuid()::text),1,8));
BEGIN IF NOT public.room_owner(room) THEN RAISE EXCEPTION 'Only the creator can do this'; END IF;
UPDATE public.room_invites SET code=c WHERE room_id=room; RETURN c; END; $$;
GRANT EXECUTE ON FUNCTION public.reset_room_invite(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_my_room(room uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF NOT public.room_owner(room) THEN RAISE EXCEPTION 'Only the creator can delete this class'; END IF;
DELETE FROM public.messages WHERE room_id=room; DELETE FROM public.requests WHERE room_id=room;
DELETE FROM public.room_members WHERE room_id=room; DELETE FROM public.rooms WHERE id=room; END; $$;
GRANT EXECUTE ON FUNCTION public.delete_my_room(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.room_member_list(room uuid) RETURNS TABLE(user_id uuid, status text, display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT m.user_id, m.status, COALESCE(p.display_name,'Student') FROM public.room_members m LEFT JOIN public.profiles p ON p.id=m.user_id WHERE m.room_id=room AND public.room_moderator(room) ORDER BY m.status DESC, m.created_at; $$;
GRANT EXECUTE ON FUNCTION public.room_member_list(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_room_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rname text;
BEGIN SELECT name INTO rname FROM public.rooms WHERE id=NEW.room_id;
INSERT INTO public.notifications(user_id,title,body,link)
SELECT m.user_id, CASE WHEN NEW.pinned THEN 'Announcement in '||rname ELSE 'New post in '||rname END, NEW.author_name||': '||left(NEW.body,140), '/lecture-room'
FROM public.room_members m WHERE m.room_id=NEW.room_id AND m.status='active' AND m.user_id<>NEW.author_id;
RETURN NEW; END; $$;
CREATE TRIGGER messages_notify_members AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.notify_room_message();

CREATE OR REPLACE FUNCTION public.notify_join_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF NEW.status='pending' THEN INSERT INTO public.notifications(user_id,title,body,link) SELECT owner_id,'Join request for '||name,'A student wants to join your class.','/lecture-room' FROM public.rooms WHERE id=NEW.room_id; END IF; RETURN NEW; END; $$;
CREATE TRIGGER room_members_join_request AFTER INSERT ON public.room_members FOR EACH ROW EXECUTE FUNCTION public.notify_join_request();

CREATE POLICY room_files_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='room-files' AND (public.room_access(((storage.foldername(name))[1])::uuid) OR public.room_moderator(((storage.foldername(name))[1])::uuid)));
CREATE POLICY room_files_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='room-files' AND (public.room_access(((storage.foldername(name))[1])::uuid) OR public.room_moderator(((storage.foldername(name))[1])::uuid)));