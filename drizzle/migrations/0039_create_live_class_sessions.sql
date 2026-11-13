CREATE TABLE public.live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecturer_id uuid NOT NULL,
  university text NOT NULL DEFAULT 'Obafemi Awolowo University' CHECK (char_length(university) BETWEEN 2 AND 120),
  course_code text NOT NULL CHECK (char_length(course_code) BETWEEN 1 AND 20),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  faculty text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  extra_departments text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','ended','cancelled')),
  stream_provider text NOT NULL DEFAULT '' CHECK (char_length(stream_provider) <= 40),
  stream_room text NOT NULL DEFAULT '' CHECK (char_length(stream_room) <= 160),
  playback_url text NOT NULL DEFAULT '' CHECK (playback_url = '' OR playback_url ~* '^https://'),
  recording_url text NOT NULL DEFAULT '' CHECK (recording_url = '' OR recording_url ~* '^https://'),
  attendance_enabled boolean NOT NULL DEFAULT true,
  scheduled_at timestamptz NOT NULL,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_sessions TO authenticated;
GRANT ALL ON public.live_sessions TO service_role;
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

CREATE INDEX live_sessions_lecturer_idx ON public.live_sessions (lecturer_id, scheduled_at DESC);
CREATE INDEX live_sessions_audience_idx ON public.live_sessions (department, level, status);
CREATE INDEX live_sessions_schedule_idx ON public.live_sessions (status, scheduled_at);

CREATE OR REPLACE FUNCTION public.validate_live_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'scheduled' THEN
      RAISE EXCEPTION 'New live sessions must start as scheduled';
    END IF;
    NEW.started_at := NULL;
    NEW.ended_at := NULL;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF NEW.lecturer_id <> OLD.lecturer_id THEN
    RAISE EXCEPTION 'The session lecturer cannot be changed';
  END IF;
  IF OLD.status = 'scheduled' AND NEW.status NOT IN ('scheduled','live','cancelled') THEN
    RAISE EXCEPTION 'Invalid live-session status change';
  ELSIF OLD.status = 'live' AND NEW.status NOT IN ('live','ended') THEN
    RAISE EXCEPTION 'A live session can only be ended';
  ELSIF OLD.status IN ('ended','cancelled') AND NEW.status <> OLD.status THEN
    RAISE EXCEPTION 'A closed session cannot be reopened';
  END IF;
  IF OLD.status <> 'scheduled' AND NEW.scheduled_at <> OLD.scheduled_at THEN
    RAISE EXCEPTION 'The schedule cannot change after a session starts';
  END IF;
  IF OLD.status = 'scheduled' AND NEW.status = 'live' THEN
    NEW.started_at := now();
    NEW.ended_at := NULL;
  ELSIF OLD.status = 'live' AND NEW.status = 'ended' THEN
    NEW.ended_at := now();
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_live_session_write
BEFORE INSERT OR UPDATE ON public.live_sessions
FOR EACH ROW EXECUTE FUNCTION public.validate_live_session();

CREATE OR REPLACE FUNCTION public.can_read_live_session(_session_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.live_sessions s
    WHERE s.id = _session_id AND (
      s.lecturer_id = auth.uid() OR public.is_admin()
      OR public.reaches_me(s.department, s.extra_departments, s.level)
      OR public.course_on_my_timetable(s.course_code)
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_read_live_session(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_read_live_session(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_host_live_session(_session_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.live_sessions s
    WHERE s.id = _session_id AND (s.lecturer_id = auth.uid() OR public.is_admin())
  );
$$;
REVOKE ALL ON FUNCTION public.can_host_live_session(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_host_live_session(uuid) TO authenticated;

CREATE POLICY "read accessible live sessions" ON public.live_sessions FOR SELECT TO authenticated
USING (
  lecturer_id = auth.uid() OR public.is_admin()
  OR public.reaches_me(department, extra_departments, level)
  OR public.course_on_my_timetable(course_code)
);
CREATE POLICY "lecturers schedule live sessions" ON public.live_sessions FOR INSERT TO authenticated
WITH CHECK (lecturer_id = auth.uid() AND (public.is_lecturer() OR public.is_admin()));
CREATE POLICY "lecturers manage own live sessions" ON public.live_sessions FOR UPDATE TO authenticated
USING (lecturer_id = auth.uid() OR public.is_admin())
WITH CHECK ((lecturer_id = auth.uid() AND (public.is_lecturer() OR public.is_admin())) OR public.is_admin());
CREATE POLICY "lecturers delete scheduled sessions" ON public.live_sessions FOR DELETE TO authenticated
USING ((lecturer_id = auth.uid() OR public.is_admin()) AND status = 'scheduled');

CREATE TABLE public.live_session_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  student_name text NOT NULL DEFAULT 'Student' CHECK (char_length(student_name) <= 120),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 300),
  is_answered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.live_session_questions TO authenticated;
GRANT ALL ON public.live_session_questions TO service_role;
ALTER TABLE public.live_session_questions ENABLE ROW LEVEL SECURITY;
CREATE INDEX live_session_questions_session_idx ON public.live_session_questions (session_id, created_at);

CREATE OR REPLACE FUNCTION public.set_live_question_author() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.student_id := auth.uid();
  SELECT coalesce(nullif(p.display_name,''),'Student') INTO NEW.student_name
  FROM public.profiles p WHERE p.id = auth.uid();
  NEW.student_name := coalesce(NEW.student_name,'Student');
  NEW.is_answered := false;
  NEW.created_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER set_live_question_author_write
BEFORE INSERT ON public.live_session_questions
FOR EACH ROW EXECUTE FUNCTION public.set_live_question_author();

CREATE POLICY "read live session questions" ON public.live_session_questions FOR SELECT TO authenticated
USING (public.can_read_live_session(session_id));
CREATE POLICY "students ask live session questions" ON public.live_session_questions FOR INSERT TO authenticated
WITH CHECK (
  student_id = auth.uid() AND public.can_read_live_session(session_id)
  AND EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND s.status = 'live')
);
CREATE POLICY "remove live session questions" ON public.live_session_questions FOR DELETE TO authenticated
USING (student_id = auth.uid() OR public.can_host_live_session(session_id));

CREATE OR REPLACE FUNCTION public.answer_live_session_question(_question_id uuid, _answered boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required';
  END IF;
  UPDATE public.live_session_questions q
  SET is_answered = _answered
  WHERE q.id = _question_id AND public.can_host_live_session(q.session_id);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question not found or not permitted';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.answer_live_session_question(uuid,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.answer_live_session_question(uuid,boolean) TO authenticated;

CREATE TABLE public.live_session_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  matric_no text NOT NULL DEFAULT '' CHECK (char_length(matric_no) <= 30),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  duration_mins integer NOT NULL DEFAULT 0 CHECK (duration_mins BETWEEN 0 AND 100000),
  UNIQUE (session_id, student_id)
);
GRANT SELECT, INSERT, UPDATE ON public.live_session_attendance TO authenticated;
GRANT ALL ON public.live_session_attendance TO service_role;
ALTER TABLE public.live_session_attendance ENABLE ROW LEVEL SECURITY;
CREATE INDEX live_session_attendance_session_idx ON public.live_session_attendance (session_id, joined_at);

CREATE OR REPLACE FUNCTION public.touch_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.session_id := OLD.session_id;
  NEW.student_id := OLD.student_id;
  NEW.joined_at := OLD.joined_at;
  NEW.last_seen_at := now();
  NEW.duration_mins := GREATEST(OLD.duration_mins, LEAST(100000, FLOOR(EXTRACT(EPOCH FROM (now() - OLD.joined_at)) / 60)::integer));
  RETURN NEW;
END;
$$;
CREATE TRIGGER touch_live_attendance_write
BEFORE UPDATE ON public.live_session_attendance
FOR EACH ROW EXECUTE FUNCTION public.touch_live_attendance();

CREATE POLICY "read own or hosted attendance" ON public.live_session_attendance FOR SELECT TO authenticated
USING (student_id = auth.uid() OR public.can_host_live_session(session_id));
CREATE POLICY "students join live attendance" ON public.live_session_attendance FOR INSERT TO authenticated
WITH CHECK (
  student_id = auth.uid() AND public.can_read_live_session(session_id)
  AND EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND s.status = 'live' AND s.attendance_enabled)
);
CREATE POLICY "students update own live attendance" ON public.live_session_attendance FOR UPDATE TO authenticated
USING (
  student_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND s.status = 'live' AND s.attendance_enabled)
)
WITH CHECK (student_id = auth.uid());
