CREATE OR REPLACE FUNCTION public.can_read_material(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.lecturer_handouts h
    WHERE h.file_path = _path AND (h.author_id = auth.uid() OR public.is_admin() OR public.course_on_my_timetable(h.course_code)));
$$;
REVOKE EXECUTE ON FUNCTION public.can_read_material(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_material(text) TO authenticated;
DROP POLICY IF EXISTS "read shared materials" ON storage.objects;
CREATE POLICY "read shared materials" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'course-materials' AND (owner_id = (select auth.uid()::text) OR public.can_read_material(name)));