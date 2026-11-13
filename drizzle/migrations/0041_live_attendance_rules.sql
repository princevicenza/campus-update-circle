ALTER TABLE public.live_sessions
  ADD COLUMN attendance_min_minutes integer NOT NULL DEFAULT 0 CHECK (attendance_min_minutes BETWEEN 0 AND 600),
  ADD COLUMN attendance_late_after_minutes integer NOT NULL DEFAULT 0 CHECK (attendance_late_after_minutes BETWEEN 0 AND 600),
  ADD COLUMN attendance_late_policy text NOT NULL DEFAULT 'mark_late' CHECK (attendance_late_policy IN ('mark_late','lock'));

ALTER TABLE public.live_session_attendance
  ADD COLUMN active_seconds integer NOT NULL DEFAULT 0 CHECK (active_seconds BETWEEN 0 AND 6000000),
  ADD COLUMN joined_after_minutes integer NOT NULL DEFAULT 0 CHECK (joined_after_minutes BETWEEN 0 AND 100000);

UPDATE public.live_session_attendance SET active_seconds = duration_mins * 60;

-- On join: record how late the student arrived and enforce a strict late lock.
CREATE OR REPLACE FUNCTION public.start_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.live_sessions;
BEGIN
  SELECT * INTO s FROM public.live_sessions WHERE id = NEW.session_id;
  NEW.joined_at := now();
  NEW.last_seen_at := now();
  NEW.active_seconds := 0;
  NEW.duration_mins := 0;
  NEW.joined_after_minutes := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - COALESCE(s.started_at, now()))) / 60)::integer);
  IF s.attendance_late_after_minutes > 0 AND s.attendance_late_policy = 'lock'
     AND NEW.joined_after_minutes >= s.attendance_late_after_minutes THEN
    RAISE EXCEPTION 'Attendance closed % minutes after the class started', s.attendance_late_after_minutes;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER start_live_attendance_write
BEFORE INSERT ON public.live_session_attendance
FOR EACH ROW EXECUTE FUNCTION public.start_live_attendance();

-- Heartbeats only credit time actually spent in the class tab (gaps over 2 minutes are not counted).
CREATE OR REPLACE FUNCTION public.touch_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.session_id := OLD.session_id;
  NEW.student_id := OLD.student_id;
  NEW.joined_at := OLD.joined_at;
  NEW.joined_after_minutes := OLD.joined_after_minutes;
  NEW.last_seen_at := now();
  NEW.active_seconds := LEAST(6000000, OLD.active_seconds + LEAST(120, GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - OLD.last_seen_at)))::integer)));
  NEW.duration_mins := NEW.active_seconds / 60;
  RETURN NEW;
END;
$$;