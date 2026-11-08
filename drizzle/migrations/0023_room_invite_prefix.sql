ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS invite_prefix text NOT NULL DEFAULT '' CHECK (invite_prefix ~ '^[A-Z0-9]{0,6}$');

CREATE OR REPLACE FUNCTION public.new_room_invite_code(room uuid) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=public AS $$
DECLARE r record; p text; m text[]; h text := upper(replace(gen_random_uuid()::text,'-',''));
BEGIN
  SELECT name, kind, invite_prefix INTO r FROM public.rooms WHERE id=room;
  p := coalesce(nullif(r.invite_prefix,''),'');
  IF p='' AND r.name IS NOT NULL THEN
    m := regexp_match(upper(r.name), '([A-Z]{2,4})\s*-?\s*[0-9]{3}');
    IF m IS NOT NULL THEN p := m[1];
    ELSE
      m := regexp_match(upper(r.name), '([A-Z]+)');
      IF m IS NOT NULL AND length(m[1])>=2 THEN p := left(m[1], CASE WHEN length(m[1])<=4 THEN 4 ELSE 3 END); END IF;
    END IF;
  END IF;
  IF p='' THEN p := CASE WHEN r.kind ILIKE '%circle%' THEN 'CIRCLE' ELSE 'ROOM' END; END IF;
  RETURN p||'-'||substr(h,1,4)||'-'||substr(h,14,4)||'-'||substr(h,21,4);
END; $$;
REVOKE EXECUTE ON FUNCTION public.new_room_invite_code(uuid) FROM PUBLIC, anon, authenticated;

UPDATE public.room_invites SET code = public.new_room_invite_code(room_id);