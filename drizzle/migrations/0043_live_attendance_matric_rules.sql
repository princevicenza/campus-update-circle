ALTER TABLE public.live_sessions ADD COLUMN attendance_require_matric boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX live_session_attendance_matric_unique ON public.live_session_attendance (session_id, upper(matric_no)) WHERE matric_no <> '';

CREATE OR REPLACE FUNCTION public.check_live_attendance_matric() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE req boolean;
BEGIN
  NEW.matric_no := upper(trim(coalesce(NEW.matric_no, '')));
  IF TG_OP = 'UPDATE' AND coalesce(current_setting('app.live_manual_attendance', true), '') <> 'on' THEN
    NEW.matric_no := OLD.matric_no;
  END IF;
  IF TG_OP = 'INSERT' AND coalesce(current_setting('app.live_manual_attendance', true), '') <> 'on' THEN
    SELECT attendance_require_matric INTO req FROM public.live_sessions WHERE id = NEW.session_id;
    IF req AND NEW.matric_no = '' THEN RAISE EXCEPTION 'This class requires your matric number to sign in.'; END IF;
  END IF;
  IF NEW.matric_no <> '' AND EXISTS (SELECT 1 FROM public.live_session_attendance a WHERE a.session_id = NEW.session_id AND upper(a.matric_no) = NEW.matric_no AND a.id <> NEW.id) THEN
    RAISE EXCEPTION 'This matric number has already been registered for this class.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_live_attendance_matric() FROM public, anon;
CREATE TRIGGER check_live_attendance_matric_write
BEFORE INSERT OR UPDATE ON public.live_session_attendance
FOR EACH ROW EXECUTE FUNCTION public.check_live_attendance_matric();