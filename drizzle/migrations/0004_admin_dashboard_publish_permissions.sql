CREATE TABLE public.role_permissions (
  role text PRIMARY KEY CHECK (role IN ('editor','class_rep','pro','senate','moderator')),
  can_publish boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.role_permissions TO anon, authenticated;
GRANT ALL ON public.role_permissions TO service_role;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_role_permissions ON public.role_permissions FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.role_permissions(role, can_publish) VALUES
  ('editor', true), ('class_rep', false), ('pro', false), ('senate', false), ('moderator', false);

-- Admins always publish; other roles publish when the admin enables it.
CREATE OR REPLACE FUNCTION public.is_editor() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_roles r
    LEFT JOIN public.role_permissions p ON p.role = r.role
    WHERE r.user_id = auth.uid() AND (r.role = 'admin' OR p.can_publish)
  );
$$;

CREATE OR REPLACE FUNCTION public.set_role_publish(target_role text, allowed boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only administrators can change permissions'; END IF;
  UPDATE public.role_permissions SET can_publish = allowed, updated_at = now() WHERE role = target_role;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown role'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.set_role_publish(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_role_publish(text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_members() RETURNS TABLE(id uuid, user_id uuid, role text, area text, display_name text, faculty text, department text, level text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT r.id, r.user_id, r.role, r.area, p.display_name, p.faculty, p.department, p.level
  FROM public.user_roles r LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE public.is_admin() ORDER BY r.role, p.display_name;
$$;
REVOKE ALL ON FUNCTION public.admin_members() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_members() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_revoke_role(role_row uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE target public.user_roles;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only administrators can remove roles'; END IF;
  SELECT * INTO target FROM public.user_roles WHERE id = role_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'Role not found'; END IF;
  IF target.role = 'admin' THEN RAISE EXCEPTION 'Administrator roles cannot be removed here'; END IF;
  DELETE FROM public.user_roles WHERE id = role_row;
  INSERT INTO public.notifications(user_id, title, body, link)
  VALUES (target.user_id, 'Verified role removed', 'Your verified role was removed by an administrator.', '/account');
END $$;
REVOKE ALL ON FUNCTION public.admin_revoke_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_revoke_role(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_reviewed_applications() RETURNS TABLE(id uuid, role text, area text, position_title text, status text, reviewed_at timestamptz, display_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT a.id, a.role, a.area, a.position_title, a.status, a.reviewed_at, p.display_name
  FROM public.role_applications a LEFT JOIN public.profiles p ON p.id = a.user_id
  WHERE public.is_admin() AND a.status <> 'pending' ORDER BY a.reviewed_at DESC NULLS LAST LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.admin_reviewed_applications() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_reviewed_applications() TO authenticated;