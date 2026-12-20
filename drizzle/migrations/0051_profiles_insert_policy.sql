DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'own_profile_insert'
  ) THEN
    CREATE POLICY own_profile_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
  END IF;
END $$;

INSERT INTO public.profiles (id, display_name)
SELECT id, left(coalesce(nullif(trim(raw_user_meta_data->>'display_name'), ''), nullif(trim(raw_user_meta_data->>'full_name'), ''), nullif(trim(raw_user_meta_data->>'name'), ''), ''), 80)
FROM auth.users
ON CONFLICT (id) DO NOTHING;
