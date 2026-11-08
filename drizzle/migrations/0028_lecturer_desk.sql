ALTER TABLE public.profiles ADD COLUMN account_type text NOT NULL DEFAULT 'student' CHECK (account_type IN ('student','lecturer'));
ALTER TABLE public.profiles ADD COLUMN staff_title text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN office_location text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN office_hours text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.create_student_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.profiles(id,display_name,account_type) VALUES (new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Student'),
    CASE WHEN new.raw_user_meta_data->>'account_type'='lecturer' THEN 'lecturer' ELSE 'student' END);
  RETURN new;
END; $$;

CREATE OR REPLACE FUNCTION public.lecturer_office(lecturer uuid) RETURNS TABLE(account_type text, staff_title text, office_location text, office_hours text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.account_type, p.staff_title, p.office_location, p.office_hours FROM public.profiles p WHERE p.id = lecturer AND p.account_type='lecturer';
$$;
GRANT EXECUTE ON FUNCTION public.lecturer_office(uuid) TO anon, authenticated;

CREATE TABLE public.lecturer_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  course_code text NOT NULL DEFAULT '' CHECK (char_length(course_code) <= 20),
  faculty text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'notice' CHECK (kind IN ('notice','test','venue','assignment','cancelled')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 3000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lecturer_notices TO anon;
GRANT SELECT, INSERT, DELETE ON public.lecturer_notices TO authenticated;
GRANT ALL ON public.lecturer_notices TO service_role;
ALTER TABLE public.lecturer_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read notices" ON public.lecturer_notices FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "lecturers post notices" ON public.lecturer_notices FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND public.is_lecturer());
CREATE POLICY "delete own notices" ON public.lecturer_notices FOR DELETE TO authenticated USING (author_id = auth.uid() OR public.is_admin());

CREATE TABLE public.lecturer_handouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  course_code text NOT NULL DEFAULT '' CHECK (char_length(course_code) <= 20),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  link_url text NOT NULL CHECK (link_url ~* '^https://'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lecturer_handouts TO anon;
GRANT SELECT, INSERT, DELETE ON public.lecturer_handouts TO authenticated;
GRANT ALL ON public.lecturer_handouts TO service_role;
ALTER TABLE public.lecturer_handouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read handouts" ON public.lecturer_handouts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "lecturers add handouts" ON public.lecturer_handouts FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND public.is_lecturer());
CREATE POLICY "delete own handouts" ON public.lecturer_handouts FOR DELETE TO authenticated USING (author_id = auth.uid() OR public.is_admin());