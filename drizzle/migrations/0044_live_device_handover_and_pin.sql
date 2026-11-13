ALTER TABLE public.live_session_attendance
  ADD COLUMN device_token text NOT NULL DEFAULT '',
  ADD COLUMN device_label text NOT NULL DEFAULT '',
  ADD COLUMN device_seen_at timestamptz,
  ADD COLUMN transfer_token text NOT NULL DEFAULT '',
  ADD COLUMN transfer_label text NOT NULL DEFAULT '',
  ADD COLUMN transfer_requested_at timestamptz,
  ADD COLUMN pin_checks integer NOT NULL DEFAULT 0,
  ADD COLUMN pin_last_round uuid,
  ADD COLUMN pin_attempt_round uuid,
  ADD COLUMN pin_attempts integer NOT NULL DEFAULT 0;

ALTER TABLE public.live_sessions
  ADD COLUMN pin_round uuid,
  ADD COLUMN pin_expires_at timestamptz,
  ADD COLUMN pin_rounds integer NOT NULL DEFAULT 0;

CREATE TABLE public.live_session_pins (
  session_id uuid PRIMARY KEY REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  pin text NOT NULL,
  round uuid NOT NULL,
  expires_at timestamptz NOT NULL
);
GRANT ALL ON public.live_session_pins TO service_role;
ALTER TABLE public.live_session_pins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.start_live_attendance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.live_sessions; manual boolean := coalesce(current_setting('app.live_manual_attendance', true),'') = 'on';
BEGIN
  SELECT * INTO s FROM public.live_sessions WHERE id = NEW.session_id;
  NEW.joined_at := now();
  NEW.last_seen_at := now();
  NEW.active_seconds := 0;
  NEW.duration_mins := 0;
  NEW.pin_checks := 0; NEW.pin_last_round := NULL; NEW.pin_attempt_round := NULL; NEW.pin_attempts := 0;
  NEW.transfer_token := ''; NEW.transfer_label := ''; NEW.transfer_requested_at := NULL;
  NEW.device_token := left(coalesce(NEW.device_token,''),64);
  NEW.device_label := left(coalesce(NEW.device_label,''),60);
  NEW.device_seen_at := CASE WHEN NEW.device_token = '' THEN NULL ELSE now() END;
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
  IF coalesce(current_setting('app.live_rpc', true),'') = 'on' THEN
    RETURN NEW;
  END IF;
  IF coalesce(current_setting('app.live_manual_attendance', true),'') = 'on' THEN
    RETURN OLD #= hstore(ARRAY['override_status','lecturer_note','matric_no'], ARRAY[NEW.override_status, NEW.lecturer_note, NEW.matric_no]);
  END IF;
  -- direct client updates change nothing; time is credited only through the device heartbeat
  RETURN OLD;
END;
$$;

CREATE OR REPLACE FUNCTION public.live_attendance_heartbeat(_session_id uuid, _token text, _label text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.live_session_attendance; s public.live_sessions; gap integer;
BEGIN
  IF auth.uid() IS NULL OR coalesce(_token,'') = '' THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO a FROM public.live_session_attendance WHERE session_id = _session_id AND student_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('state','none'); END IF;
  SELECT * INTO s FROM public.live_sessions WHERE id = _session_id;
  PERFORM set_config('app.live_rpc','on',true);
  IF a.device_token = '' OR a.device_token = _token OR a.device_seen_at IS NULL OR a.device_seen_at < now() - interval '150 seconds' THEN
    gap := LEAST(120, GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - a.last_seen_at)))::integer));
    UPDATE public.live_session_attendance SET
      device_token = left(_token,64), device_label = left(coalesce(_label,''),60), device_seen_at = now(),
      transfer_token = CASE WHEN transfer_token = _token THEN '' ELSE transfer_token END,
      last_seen_at = now(),
      active_seconds = CASE WHEN s.status = 'live' AND a.device_token = left(_token,64) THEN LEAST(6000000, active_seconds + gap) ELSE active_seconds END,
      duration_mins = (CASE WHEN s.status = 'live' AND a.device_token = left(_token,64) THEN LEAST(6000000, active_seconds + gap) ELSE active_seconds END) / 60
    WHERE id = a.id RETURNING * INTO a;
    PERFORM set_config('app.live_rpc','',true);
    RETURN jsonb_build_object('state','active','transfer_label', CASE WHEN a.transfer_token <> '' AND a.transfer_requested_at > now() - interval '3 minutes' THEN a.transfer_label ELSE NULL END);
  END IF;
  PERFORM set_config('app.live_rpc','',true);
  RETURN jsonb_build_object('state','blocked','device_label',a.device_label,
    'pending', a.transfer_token = _token AND a.transfer_requested_at > now() - interval '3 minutes');
END;
$$;

CREATE OR REPLACE FUNCTION public.request_live_device_transfer(_session_id uuid, _token text, _label text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR coalesce(_token,'') = '' THEN RAISE EXCEPTION 'Sign in required'; END IF;
  PERFORM set_config('app.live_rpc','on',true);
  UPDATE public.live_session_attendance SET transfer_token = left(_token,64), transfer_label = left(coalesce(_label,'Another device'),60), transfer_requested_at = now()
  WHERE session_id = _session_id AND student_id = auth.uid() AND device_token <> left(_token,64);
  PERFORM set_config('app.live_rpc','',true);
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_live_device_transfer(_session_id uuid, _token text, _grant boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  PERFORM set_config('app.live_rpc','on',true);
  UPDATE public.live_session_attendance SET
    device_token = CASE WHEN _grant AND transfer_token <> '' THEN transfer_token ELSE device_token END,
    device_label = CASE WHEN _grant AND transfer_token <> '' THEN transfer_label ELSE device_label END,
    device_seen_at = now(),
    transfer_token = '', transfer_label = '', transfer_requested_at = NULL
  WHERE session_id = _session_id AND student_id = auth.uid() AND device_token = left(coalesce(_token,''),64);
  IF NOT FOUND THEN PERFORM set_config('app.live_rpc','',true); RAISE EXCEPTION 'Only the device currently in class can answer this request'; END IF;
  PERFORM set_config('app.live_rpc','',true);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_live_pin(_session_id uuid, _seconds integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p text := lpad(floor(random()*10000)::int::text, 4, '0'); r uuid := gen_random_uuid(); ex timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_host_live_session(_session_id) THEN RAISE EXCEPTION 'Only the host lecturer can send a class code'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.live_sessions WHERE id = _session_id AND status = 'live') THEN RAISE EXCEPTION 'Start the class before sending a code'; END IF;
  ex := now() + make_interval(secs => LEAST(600, GREATEST(30, coalesce(_seconds,90))));
  INSERT INTO public.live_session_pins (session_id, pin, round, expires_at) VALUES (_session_id, p, r, ex)
  ON CONFLICT (session_id) DO UPDATE SET pin = EXCLUDED.pin, round = EXCLUDED.round, expires_at = EXCLUDED.expires_at;
  UPDATE public.live_sessions SET pin_round = r, pin_expires_at = ex, pin_rounds = pin_rounds + 1 WHERE id = _session_id;
  RETURN jsonb_build_object('pin',p,'round',r,'expires_at',ex);
END;
$$;

CREATE OR REPLACE FUNCTION public.current_live_pin(_session_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE x public.live_session_pins;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_host_live_session(_session_id) THEN RETURN NULL; END IF;
  SELECT * INTO x FROM public.live_session_pins WHERE session_id = _session_id AND expires_at > now();
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('pin',x.pin,'round',x.round,'expires_at',x.expires_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_live_pin(_session_id uuid, _token text, _pin text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.live_session_attendance; x public.live_session_pins; tries integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO x FROM public.live_session_pins WHERE session_id = _session_id AND expires_at > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'There is no class code open right now'; END IF;
  SELECT * INTO a FROM public.live_session_attendance WHERE session_id = _session_id AND student_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mark yourself present first'; END IF;
  IF a.device_token <> left(coalesce(_token,''),64) THEN RAISE EXCEPTION 'This device is not the one in class'; END IF;
  IF a.pin_last_round = x.round THEN RETURN true; END IF;
  tries := CASE WHEN a.pin_attempt_round = x.round THEN a.pin_attempts ELSE 0 END;
  IF tries >= 5 THEN RAISE EXCEPTION 'Too many wrong tries for this code'; END IF;
  PERFORM set_config('app.live_rpc','on',true);
  IF trim(coalesce(_pin,'')) = x.pin THEN
    UPDATE public.live_session_attendance SET pin_checks = pin_checks + 1, pin_last_round = x.round, pin_attempt_round = x.round, pin_attempts = tries + 1 WHERE id = a.id;
    PERFORM set_config('app.live_rpc','',true);
    RETURN true;
  END IF;
  UPDATE public.live_session_attendance SET pin_attempt_round = x.round, pin_attempts = tries + 1 WHERE id = a.id;
  PERFORM set_config('app.live_rpc','',true);
  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.live_attendance_heartbeat(uuid,text,text) FROM public, anon;
REVOKE ALL ON FUNCTION public.request_live_device_transfer(uuid,text,text) FROM public, anon;
REVOKE ALL ON FUNCTION public.respond_live_device_transfer(uuid,text,boolean) FROM public, anon;
REVOKE ALL ON FUNCTION public.start_live_pin(uuid,integer) FROM public, anon;
REVOKE ALL ON FUNCTION public.current_live_pin(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.submit_live_pin(uuid,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.live_attendance_heartbeat(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_live_device_transfer(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_live_device_transfer(uuid,text,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_live_pin(uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_live_pin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_live_pin(uuid,text,text) TO authenticated;