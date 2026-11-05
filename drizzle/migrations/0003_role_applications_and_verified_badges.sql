CREATE TABLE public.role_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL CHECK (role IN ('editor','class_rep','pro','senate','moderator')),
  area text NOT NULL DEFAULT '' CHECK (length(area) <= 160),
  position_title text NOT NULL CHECK (length(position_title) BETWEEN 2 AND 120),
  evidence text NOT NULL CHECK (length(evidence) BETWEEN 10 AND 2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.role_applications TO authenticated;
GRANT ALL ON public.role_applications TO service_role;
ALTER TABLE public.role_applications ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='admin');
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE POLICY apply_for_role ON public.role_applications FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL);
CREATE POLICY read_role_applications ON public.role_applications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE UNIQUE INDEX role_applications_one_pending ON public.role_applications (user_id, role) WHERE status = 'pending';

-- Only admins can decide; approval grants the role atomically.
CREATE OR REPLACE FUNCTION public.review_role_application(application uuid, approve boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE app public.role_applications;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only administrators can review role applications'; END IF;
  SELECT * INTO app FROM public.role_applications WHERE id = application FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF app.status <> 'pending' THEN RAISE EXCEPTION 'Application already reviewed'; END IF;
  UPDATE public.role_applications SET status = CASE WHEN approve THEN 'approved' ELSE 'rejected' END,
    reviewed_by = auth.uid(), reviewed_at = now() WHERE id = application;
  IF approve THEN
    INSERT INTO public.user_roles(user_id, role, area) VALUES (app.user_id, app.role, app.area)
    ON CONFLICT (user_id, role, area) DO NOTHING;
  END IF;
  INSERT INTO public.notifications(user_id, title, body, link) VALUES (app.user_id,
    CASE WHEN approve THEN 'You are now verified' ELSE 'Role application update' END,
    CASE WHEN approve THEN 'Your ' || app.position_title || ' role was approved. A verified badge now shows on your posts and messages.'
         ELSE 'Your ' || app.position_title || ' application was not approved. Contact the editorial team for details.' END,
    '/account');
END $$;
REVOKE ALL ON FUNCTION public.review_role_application(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_role_application(uuid, boolean) TO authenticated;

-- Public, read-only badge lookup: exposes only role + area for given users.
CREATE OR REPLACE FUNCTION public.verified_roles(user_ids uuid[]) RETURNS TABLE(user_id uuid, role text, area text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT r.user_id, r.role, r.area FROM public.user_roles r WHERE r.user_id = ANY(user_ids) LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.verified_roles(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verified_roles(uuid[]) TO anon, authenticated;

-- Applicant names for the admin review list.
CREATE OR REPLACE FUNCTION public.role_application_names(user_ids uuid[]) RETURNS TABLE(id uuid, display_name text, faculty text, department text, level text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.id, p.display_name, p.faculty, p.department, p.level FROM public.profiles p WHERE public.is_admin() AND p.id = ANY(user_ids);
$$;
REVOKE ALL ON FUNCTION public.role_application_names(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.role_application_names(uuid[]) TO authenticated;