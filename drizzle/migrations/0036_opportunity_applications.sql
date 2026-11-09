CREATE TABLE public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'external' CHECK (kind IN ('external','direct')),
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('saved','applied')),
  full_name text NOT NULL DEFAULT '' CHECK (length(full_name) <= 120),
  email text NOT NULL DEFAULT '' CHECK (length(email) <= 200),
  phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 2000),
  cv_path text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, post_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_applications TO authenticated;
GRANT ALL ON public.job_applications TO service_role;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read applications" ON public.job_applications FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "own insert applications" ON public.job_applications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND (cv_path = '' OR cv_path LIKE auth.uid()::text || '/%'));
CREATE POLICY "own update applications" ON public.job_applications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND (cv_path = '' OR cv_path LIKE auth.uid()::text || '/%'));
CREATE POLICY "own delete applications" ON public.job_applications FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "upload own cv" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'applications' AND owner = auth.uid() AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "read own cv or admin" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'applications' AND (owner = auth.uid() OR public.is_admin()));
CREATE POLICY "delete own cv" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'applications' AND owner = auth.uid());