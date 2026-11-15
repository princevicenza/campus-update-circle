CREATE TABLE public.quiz_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_id uuid NOT NULL,
  host_name text NOT NULL DEFAULT '',
  course_code text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','live','done')),
  seconds_per_question integer NOT NULL DEFAULT 20 CHECK (seconds_per_question BETWEEN 5 AND 120),
  question_count integer NOT NULL DEFAULT 0,
  current_index integer NOT NULL DEFAULT -1,
  round_started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.quiz_room_questions (
  room_id uuid PRIMARY KEY REFERENCES public.quiz_rooms(id) ON DELETE CASCADE,
  questions jsonb NOT NULL
);
CREATE TABLE public.quiz_players (
  room_id uuid NOT NULL REFERENCES public.quiz_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL DEFAULT '',
  score integer NOT NULL DEFAULT 0,
  streak integer NOT NULL DEFAULT 0,
  correct integer NOT NULL DEFAULT 0,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
GRANT SELECT ON public.quiz_rooms TO authenticated;
GRANT SELECT ON public.quiz_players TO authenticated;
GRANT ALL ON public.quiz_rooms, public.quiz_room_questions, public.quiz_players TO service_role;
ALTER TABLE public.quiz_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_room_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_players ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.in_quiz_room(_room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.quiz_players WHERE room_id=_room AND user_id=auth.uid()) OR EXISTS (SELECT 1 FROM public.quiz_rooms WHERE id=_room AND host_id=auth.uid());
$$;
CREATE POLICY "members read rooms" ON public.quiz_rooms FOR SELECT TO authenticated USING (public.in_quiz_room(id));
CREATE POLICY "members read players" ON public.quiz_players FOR SELECT TO authenticated USING (public.in_quiz_room(room_id));

CREATE OR REPLACE FUNCTION public.create_quiz_room(_course text, _seconds integer, _questions jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c text; r uuid; nm text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF jsonb_typeof(_questions) <> 'array' OR jsonb_array_length(_questions) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Between 1 and 50 questions'; END IF;
  LOOP
    c := upper(substr(translate(encode(gen_random_bytes(6),'base64'),'+/=0O1IL',''),1,6));
    EXIT WHEN length(c)=6 AND NOT EXISTS (SELECT 1 FROM public.quiz_rooms WHERE code=c);
  END LOOP;
  SELECT display_name INTO nm FROM public.profiles WHERE id=auth.uid();
  INSERT INTO public.quiz_rooms(code,host_id,host_name,course_code,seconds_per_question,question_count)
    VALUES (c,auth.uid(),coalesce(nm,''),left(upper(trim(_course)),20),greatest(5,least(120,_seconds)),jsonb_array_length(_questions)) RETURNING id INTO r;
  INSERT INTO public.quiz_room_questions VALUES (r,_questions);
  RETURN jsonb_build_object('id',r,'code',c);
END; $$;

CREATE OR REPLACE FUNCTION public.join_quiz_room(_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rm public.quiz_rooms; nm text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT * INTO rm FROM public.quiz_rooms WHERE code=upper(trim(_code));
  IF rm.id IS NULL THEN RAISE EXCEPTION 'No room with that code'; END IF;
  IF rm.host_id = auth.uid() THEN RETURN rm.id; END IF;
  IF rm.status='done' AND NOT EXISTS (SELECT 1 FROM public.quiz_players WHERE room_id=rm.id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'This battle has ended'; END IF;
  SELECT display_name INTO nm FROM public.profiles WHERE id=auth.uid();
  INSERT INTO public.quiz_players(room_id,user_id,display_name) VALUES (rm.id,auth.uid(),coalesce(nullif(nm,''),'Player')) ON CONFLICT DO NOTHING;
  RETURN rm.id;
END; $$;

CREATE OR REPLACE FUNCTION public.quiz_advance(_room uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rm public.quiz_rooms;
BEGIN
  SELECT * INTO rm FROM public.quiz_rooms WHERE id=_room AND host_id=auth.uid();
  IF rm.id IS NULL THEN RAISE EXCEPTION 'Only the host can do this'; END IF;
  IF rm.status='done' THEN RETURN; END IF;
  IF rm.current_index + 1 >= rm.question_count THEN
    UPDATE public.quiz_rooms SET status='done', round_started_at=NULL WHERE id=_room;
  ELSE
    UPDATE public.quiz_rooms SET status='live', current_index=rm.current_index+1, round_started_at=now() WHERE id=_room;
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.quiz_answer(_room uuid, _index integer, _pick integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE rm public.quiz_rooms; pl public.quiz_players; ans int; el numeric; pts int := 0; ok boolean;
BEGIN
  SELECT * INTO rm FROM public.quiz_rooms WHERE id=_room;
  SELECT * INTO pl FROM public.quiz_players WHERE room_id=_room AND user_id=auth.uid();
  IF pl.user_id IS NULL THEN RAISE EXCEPTION 'Join the room first'; END IF;
  IF rm.status<>'live' OR rm.current_index<>_index THEN RAISE EXCEPTION 'This question is closed'; END IF;
  IF pl.answers ? _index::text THEN RAISE EXCEPTION 'Already answered'; END IF;
  el := extract(epoch FROM now()-rm.round_started_at);
  IF el > rm.seconds_per_question + 1 THEN RAISE EXCEPTION 'Time is up for this question'; END IF;
  SELECT (questions->_index->>'answer')::int INTO ans FROM public.quiz_room_questions WHERE room_id=_room;
  ok := _pick = ans;
  IF ok THEN pts := 500 + round(500 * greatest(0, 1 - el / rm.seconds_per_question)); END IF;
  UPDATE public.quiz_players SET score=score+pts, correct=correct+(CASE WHEN ok THEN 1 ELSE 0 END), streak=CASE WHEN ok THEN streak+1 ELSE 0 END,
    answers=answers||jsonb_build_object(_index::text,_pick) WHERE room_id=_room AND user_id=auth.uid();
  RETURN jsonb_build_object('points',pts);
END; $$;

CREATE OR REPLACE FUNCTION public.quiz_state(_room uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE rm public.quiz_rooms; qs jsonb; q jsonb; reveal boolean; me jsonb;
BEGIN
  IF NOT public.in_quiz_room(_room) THEN RAISE EXCEPTION 'Join the room first'; END IF;
  SELECT * INTO rm FROM public.quiz_rooms WHERE id=_room;
  SELECT questions INTO qs FROM public.quiz_room_questions WHERE room_id=_room;
  reveal := rm.status='done' OR (rm.status='live' AND now() > rm.round_started_at + make_interval(secs => rm.seconds_per_question));
  IF rm.current_index >= 0 AND rm.status='live' THEN
    q := jsonb_build_object('q', qs->rm.current_index->'q', 'options', qs->rm.current_index->'options',
      'answer', CASE WHEN reveal THEN qs->rm.current_index->'answer' END, 'explanation', CASE WHEN reveal THEN qs->rm.current_index->'explanation' END);
  END IF;
  SELECT jsonb_build_object('answers',answers,'score',score,'streak',streak) INTO me FROM public.quiz_players WHERE room_id=_room AND user_id=auth.uid();
  RETURN jsonb_build_object('id',rm.id,'code',rm.code,'course_code',rm.course_code,'host_name',rm.host_name,'is_host',rm.host_id=auth.uid(),
    'status',rm.status,'seconds',rm.seconds_per_question,'count',rm.question_count,'index',rm.current_index,'round_started_at',rm.round_started_at,
    'server_now',now(),'reveal',reveal,'question',q,'me',me,
    'review', CASE WHEN rm.status='done' THEN qs END,
    'players',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',display_name,'score',score,'streak',streak,'correct',correct,'is_me',user_id=auth.uid()) ORDER BY score DESC, joined_at),'[]') FROM public.quiz_players WHERE room_id=_room));
END; $$;

REVOKE ALL ON FUNCTION public.in_quiz_room(uuid), public.create_quiz_room(text,integer,jsonb), public.join_quiz_room(text), public.quiz_advance(uuid), public.quiz_answer(uuid,integer,integer), public.quiz_state(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.in_quiz_room(uuid), public.create_quiz_room(text,integer,jsonb), public.join_quiz_room(text), public.quiz_advance(uuid), public.quiz_answer(uuid,integer,integer), public.quiz_state(uuid) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_players;