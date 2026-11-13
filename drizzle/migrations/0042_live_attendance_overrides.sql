ALTER TABLE public.live_session_attendance
  ADD COLUMN override_status text NOT NULL DEFAULT '' CHECK (override_status IN ('','present','late','excused','absent')),
  ADD COLUMN lecturer_note text NOT NULL DEFAULT '' CHECK (char_length(lecturer_note) <= 200),
  ADD COLUMN added_by_lecturer boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.start_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.live_sessions; manual boolean := coalesce(current_setting('app.live_manual_attendance', true),'') = 'on';
BEGIN
  SELECT * INTO s FROM public.live_sessions WHERE id = NEW.session_id;
  NEW.joined_at := now();
  NEW.last_seen_at := now();
  NEW.active_seconds := 0;
  NEW.duration_mins := 0;
  NEW.joined_after_minutes := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - COALESCE(s.started_at, now()))) / 60)::integer);
  IF NOT manual THEN
    NEW.override_status := '';
    NEW.lecturer_note := '';
    NEW.added_by_lecturer := false;
    IF s.attendance_late_after_minutes > 0 AND s.attendance_late_policy = 'lock'
       AND NEW.joined_after_minutes >= s.attendance_late_after_minutes THEN
      RAISE EXCEPTION 'Attendance closed % minutes after the class started', s.attendance_late_after_minutes;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.session_id := OLD.session_id;
  NEW.student_id := OLD.student_id;
  NEW.joined_at := OLD.joined_at;
  NEW.joined_after_minutes := OLD.joined_after_minutes;
  NEW.added_by_lecturer := OLD.added_by_lecturer;
  IF coalesce(current_setting('app.live_manual_attendance', true),'') = 'on' THEN
    NEW.active_seconds := OLD.active_seconds;
    NEW.duration_mins := OLD.duration_mins;
    NEW.last_seen_at := OLD.last_seen_at;
    RETURN NEW;
  END IF;
  NEW.override_status := OLD.override_status;
  NEW.lecturer_note := OLD.lecturer_note;
  NEW.last_seen_at := now();
  NEW.active_seconds := LEAST(6000000, OLD.active_seconds + LEAST(120, GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - OLD.last_seen_at)))::integer)));
  NEW.duration_mins := NEW.active_seconds / 60;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_live_attendance_override(_attendance_id uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF _status NOT IN ('','present','late','excused','absent') THEN RAISE EXCEPTION 'Invalid attendance status'; END IF;
  PERFORM set_config('app.live_manual_attendance','on',true);
  UPDATE public.live_session_attendance a
  SET override_status = _status, lecturer_note = left(coalesce(_note,''),200)
  WHERE a.id = _attendance_id AND public.can_host_live_session(a.session_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Attendance record not found or not permitted'; END IF;
  PERFORM set_config('app.live_manual_attendance','',true);
END;
$$;
REVOKE ALL ON FUNCTION public.set_live_attendance_override(uuid,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_live_attendance_override(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.add_live_attendance_manual(_session_id uuid, _username text, _matric text, _status text, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid; new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF NOT public.can_host_live_session(_session_id) THEN RAISE EXCEPTION 'Only the host lecturer can add attendance'; END IF;
  IF _status NOT IN ('present','late','excused') THEN RAISE EXCEPTION 'Invalid attendance status'; END IF;
  SELECT id INTO sid FROM public.profiles WHERE lower(username) = lower(trim(both '@' from trim(_username)));
  IF sid IS NULL THEN RAISE EXCEPTION 'No Campulse member with that username'; END IF;
  PERFORM set_config('app.live_manual_attendance','on',true);
  INSERT INTO public.live_session_attendance (session_id, student_id, matric_no, override_status, lecturer_note, added_by_lecturer)
  VALUES (_session_id, sid, upper(left(coalesce(trim(_matric),''),30)), _status, left(coalesce(_note,''),200), true)
  ON CONFLICT (session_id, student_id) DO UPDATE SET override_status = EXCLUDED.override_status, lecturer_note = EXCLUDED.lecturer_note
  RETURNING id INTO new_id;
  PERFORM set_config('app.live_manual_attendance','',true);
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.add_live_attendance_manual(uuid,text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.add_live_attendance_manual(uuid,text,text,text,text) TO authenticated;