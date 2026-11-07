ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS directory_visible boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS dm_policy text NOT NULL DEFAULT 'following';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,20}$');
ALTER TABLE public.profiles ADD CONSTRAINT profiles_dm_policy_check CHECK (dm_policy IN ('everyone','following','nobody'));
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique ON public.profiles (username);

CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL DEFAULT auth.uid(),
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own blocks read" ON public.user_blocks FOR SELECT TO authenticated USING (blocker_id = auth.uid());
CREATE POLICY "own blocks add" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = auth.uid() AND blocked_id <> auth.uid());
CREATE POLICY "own blocks remove" ON public.user_blocks FOR DELETE TO authenticated USING (blocker_id = auth.uid());

CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL DEFAULT auth.uid(),
  recipient_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX direct_messages_pair ON public.direct_messages (sender_id, recipient_id, created_at);
CREATE INDEX direct_messages_recipient ON public.direct_messages (recipient_id, created_at);
GRANT SELECT, INSERT ON public.direct_messages TO authenticated;
GRANT UPDATE (read) ON public.direct_messages TO authenticated;
GRANT ALL ON public.direct_messages TO service_role;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_message(recipient uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND recipient <> auth.uid()
    AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = recipient AND b.blocked_id = auth.uid()) OR (b.blocker_id = auth.uid() AND b.blocked_id = recipient))
    AND (
      EXISTS (SELECT 1 FROM direct_messages d WHERE d.sender_id = recipient AND d.recipient_id = auth.uid())
      OR COALESCE((SELECT CASE p.dm_policy
          WHEN 'everyone' THEN true
          WHEN 'following' THEN EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = recipient AND f.following_id = auth.uid())
          ELSE false END FROM profiles p WHERE p.id = recipient), false)
    )
$$;

CREATE POLICY "dm participants read" ON public.direct_messages FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
CREATE POLICY "dm send allowed" ON public.direct_messages FOR INSERT TO authenticated WITH CHECK (sender_id = auth.uid() AND public.can_message(recipient_id));
CREATE POLICY "dm recipient marks read" ON public.direct_messages FOR UPDATE TO authenticated USING (recipient_id = auth.uid()) WITH CHECK (recipient_id = auth.uid());
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;

CREATE OR REPLACE FUNCTION public.member_directory(search text DEFAULT '', only_level text DEFAULT '')
RETURNS TABLE(id uuid, display_name text, username text, faculty text, department text, level text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.display_name, p.username, p.faculty, p.department, p.level, p.avatar_url
  FROM profiles p
  WHERE p.directory_visible AND p.display_name <> ''
    AND (only_level = '' OR p.level = only_level)
    AND (search = '' OR p.display_name ILIKE '%'||search||'%' OR p.username ILIKE '%'||search||'%' OR p.department ILIKE '%'||search||'%' OR p.faculty ILIKE '%'||search||'%')
  ORDER BY p.display_name LIMIT 100
$$;

CREATE OR REPLACE FUNCTION public.member_card(student uuid)
RETURNS TABLE(id uuid, username text, dm_policy text, can_message boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.dm_policy, public.can_message(p.id) FROM profiles p WHERE p.id = student
$$;

CREATE OR REPLACE FUNCTION public.id_for_username(handle text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM profiles WHERE username = lower(handle)
$$;

CREATE OR REPLACE FUNCTION public.username_available(handle text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT EXISTS (SELECT 1 FROM profiles WHERE username = lower(handle) AND id <> auth.uid())
$$;

GRANT EXECUTE ON FUNCTION public.member_directory(text, text), public.member_card(uuid), public.id_for_username(text), public.username_available(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_message(uuid) TO authenticated;