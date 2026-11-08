CREATE OR REPLACE FUNCTION public.reaches_me(_dept text, _extra text[], _level text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid()
    AND (coalesce(_dept,'') = '' OR lower(p.department) = lower(_dept) OR lower(p.department) = ANY (SELECT lower(x) FROM unnest(coalesce(_extra,'{}')) x))
    AND (coalesce(_level,'') = '' OR p.level = _level));
$$;

CREATE OR REPLACE FUNCTION public.course_on_my_timetable(_code text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(_code,'') <> '' AND EXISTS (SELECT 1 FROM public.timetable_entries t
    WHERE upper(replace(t.course_code,' ','')) = upper(replace(_code,' ',''))
      AND (t.owner_id = auth.uid() OR (t.scope = 'class' AND public.reaches_me(t.department, t.extra_departments, t.level))));
$$;

REVOKE ALL ON FUNCTION public.reaches_me(text,text[],text) FROM public, anon;
REVOKE ALL ON FUNCTION public.course_on_my_timetable(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reaches_me(text,text[],text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.course_on_my_timetable(text) TO authenticated;

DROP POLICY IF EXISTS "read notices" ON public.lecturer_notices;
CREATE POLICY "read notices" ON public.lecturer_notices FOR SELECT TO authenticated
USING (author_id = auth.uid() OR public.is_admin() OR public.reaches_me(department, extra_departments, level) OR public.course_on_my_timetable(course_code));

DROP POLICY IF EXISTS "read handouts" ON public.lecturer_handouts;
CREATE POLICY "read handouts" ON public.lecturer_handouts FOR SELECT TO authenticated
USING (author_id = auth.uid() OR public.is_admin() OR public.course_on_my_timetable(course_code));

DROP POLICY IF EXISTS room_directory ON public.rooms;
CREATE POLICY room_directory ON public.rooms FOR SELECT TO authenticated
USING (privacy = 'public' OR owner_id = auth.uid() OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.room_members m WHERE m.room_id = rooms.id AND m.user_id = auth.uid()));