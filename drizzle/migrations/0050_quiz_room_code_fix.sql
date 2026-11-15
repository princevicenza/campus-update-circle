CREATE OR REPLACE FUNCTION public.create_quiz_room(_course text, _seconds integer, _questions jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c text; r uuid; nm text; alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF jsonb_typeof(_questions) <> 'array' OR jsonb_array_length(_questions) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'Between 1 and 50 questions'; END IF;
  LOOP
    c := '';
    FOR i IN 1..6 LOOP c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.quiz_rooms WHERE code=c);
  END LOOP;
  SELECT display_name INTO nm FROM public.profiles WHERE id=auth.uid();
  INSERT INTO public.quiz_rooms(code,host_id,host_name,course_code,seconds_per_question,question_count)
    VALUES (c,auth.uid(),coalesce(nm,''),left(upper(trim(_course)),20),greatest(5,least(120,_seconds)),jsonb_array_length(_questions)) RETURNING id INTO r;
  INSERT INTO public.quiz_room_questions VALUES (r,_questions);
  RETURN jsonb_build_object('id',r,'code',c);
END; $$;