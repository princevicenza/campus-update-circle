CREATE TABLE public.timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'personal' CHECK (scope IN ('class','personal','room')),
  faculty text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  course_code text NOT NULL CHECK (char_length(course_code) BETWEEN 1 AND 20),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  day_of_week int NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  mode text NOT NULL DEFAULT 'physical' CHECK (mode IN ('physical','online')),
  venue text NOT NULL DEFAULT '' CHECK (char_length(venue) <= 120),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  CHECK (scope <> 'room' OR room_id IS NOT NULL),
  CHECK (scope <> 'class' OR (department <> '' AND level <> ''))
);
CREATE INDEX ON public.timetable_entries (department, level);
CREATE INDEX ON public.timetable_entries (room_id);
CREATE TABLE public.timetable_hidden (
  user_id uuid NOT NULL,
  entry_id uuid NOT NULL REFERENCES public.timetable_entries(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, entry_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timetable_entries TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.timetable_hidden TO authenticated;
GRANT ALL ON public.timetable_entries, public.timetable_hidden TO service_role;
ALTER TABLE public.timetable_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_hidden ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_class_rep() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('class_rep','admin'))
$$;

CREATE POLICY "read timetable" ON public.timetable_entries FOR SELECT TO authenticated USING (
  owner_id = auth.uid() OR scope = 'class' OR (scope = 'room' AND public.room_access(room_id))
);
CREATE POLICY "add timetable" ON public.timetable_entries FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid() AND (
    scope = 'personal'
    OR (scope = 'class' AND public.is_class_rep())
    OR (scope = 'room' AND (public.room_owner(room_id) OR public.room_moderator(room_id)))
  )
);
CREATE POLICY "edit own timetable" ON public.timetable_entries FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "delete own timetable" ON public.timetable_entries FOR DELETE TO authenticated USING (owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "own hidden" ON public.timetable_hidden FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "add hidden" ON public.timetable_hidden FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "remove hidden" ON public.timetable_hidden FOR DELETE TO authenticated USING (user_id = auth.uid());