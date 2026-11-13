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
    NEW.active_seconds := OLD.active_seconds; NEW.duration_mins := OLD.duration_mins; NEW.last_seen_at := OLD.last_seen_at;
    NEW.device_token := OLD.device_token; NEW.device_label := OLD.device_label; NEW.device_seen_at := OLD.device_seen_at;
    NEW.transfer_token := OLD.transfer_token; NEW.transfer_label := OLD.transfer_label; NEW.transfer_requested_at := OLD.transfer_requested_at;
    NEW.pin_checks := OLD.pin_checks; NEW.pin_last_round := OLD.pin_last_round; NEW.pin_attempt_round := OLD.pin_attempt_round; NEW.pin_attempts := OLD.pin_attempts;
    RETURN NEW;
  END IF;
  RETURN OLD;
END;
$$;