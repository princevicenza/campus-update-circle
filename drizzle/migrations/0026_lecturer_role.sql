DO $$ DECLARE c record; BEGIN
 FOR c IN SELECT conname, conrelid::regclass t FROM pg_constraint WHERE conrelid IN ('public.role_applications'::regclass,'public.user_roles'::regclass,'public.role_permissions'::regclass) AND contype='c' AND pg_get_constraintdef(oid) LIKE '%class_rep%' LOOP
  EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', c.t, c.conname);
 END LOOP; END $$;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check CHECK (role IN ('admin','editor','class_rep','pro','senate','moderator','lecturer'));
ALTER TABLE public.role_permissions ADD CONSTRAINT role_permissions_role_check CHECK (role IN ('editor','class_rep','pro','senate','moderator','lecturer'));
ALTER TABLE public.role_applications ADD CONSTRAINT role_applications_role_check CHECK (role IN ('editor','class_rep','pro','senate','moderator','lecturer'));
ALTER TABLE public.role_applications ADD COLUMN official_email text NOT NULL DEFAULT '' CHECK (length(official_email) <= 200);
ALTER TABLE public.role_applications ADD CONSTRAINT lecturer_needs_official_email CHECK (role <> 'lecturer' OR official_email ~* '^[^@\s]+@[^@\s]+\.edu\.ng$');
INSERT INTO public.role_permissions(role, can_publish) VALUES ('lecturer', false) ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.admin_applicant_emails(user_ids uuid[])
 RETURNS TABLE(id uuid, email text, email_confirmed boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $f$ SELECT u.id, u.email::text, u.email_confirmed_at IS NOT NULL FROM auth.users u WHERE public.is_admin() AND u.id = ANY(user_ids); $f$;
REVOKE EXECUTE ON FUNCTION public.admin_applicant_emails(uuid[]) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_applicant_emails(uuid[]) TO authenticated;