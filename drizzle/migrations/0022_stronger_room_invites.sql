CREATE OR REPLACE FUNCTION public.new_room_invite_code(room uuid) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=public AS $$
DECLARE k text; h text := upper(replace(gen_random_uuid()::text,'-',''));
BEGIN
  SELECT CASE WHEN kind ILIKE '%circle%' THEN 'CIRCLE' ELSE 'ROOM' END INTO k FROM public.rooms WHERE id=room;
  RETURN coalesce(k,'ROOM')||'-'||substr(h,1,4)||'-'||substr(h,14,4)||'-'||substr(h,21,4);
END; $$;
REVOKE EXECUTE ON FUNCTION public.new_room_invite_code(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_room_invite() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN INSERT INTO public.room_invites(room_id,code) VALUES (NEW.id, public.new_room_invite_code(NEW.id)) ON CONFLICT DO NOTHING; RETURN NEW; END; $$;

UPDATE public.room_invites SET code = public.new_room_invite_code(room_id);

CREATE OR REPLACE FUNCTION public.reset_room_invite(room uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c text := public.new_room_invite_code(room);
BEGIN IF NOT public.room_owner(room) THEN RAISE EXCEPTION 'Only the creator can do this'; END IF;
UPDATE public.room_invites SET code=c WHERE room_id=room; RETURN c; END; $$;

CREATE TABLE public.invite_attempts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.invite_attempts TO service_role;
ALTER TABLE public.invite_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX invite_attempts_user_time ON public.invite_attempts(user_id, created_at);

CREATE OR REPLACE FUNCTION public.join_room_with_code(invite text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF (SELECT count(*) FROM public.invite_attempts WHERE user_id=auth.uid() AND created_at > now()-interval '10 minutes') >= 5 THEN
    RAISE EXCEPTION 'Too many wrong codes. Please wait 10 minutes and try again.';
  END IF;
  SELECT rm.* INTO r FROM public.room_invites i JOIN public.rooms rm ON rm.id=i.room_id WHERE i.code=upper(trim(invite));
  IF NOT FOUND THEN
    INSERT INTO public.invite_attempts(user_id) VALUES (auth.uid());
    RETURN NULL;
  END IF;
  IF r.locked AND r.owner_id<>auth.uid() THEN RAISE EXCEPTION 'This class is locked'; END IF;
  INSERT INTO public.room_members(room_id,user_id,status) VALUES (r.id,auth.uid(),CASE WHEN r.require_approval THEN 'pending' ELSE 'active' END) ON CONFLICT DO NOTHING;
  RETURN r.id;
END; $$;
GRANT EXECUTE ON FUNCTION public.join_room_with_code(text) TO authenticated;