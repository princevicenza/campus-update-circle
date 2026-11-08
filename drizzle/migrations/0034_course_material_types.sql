ALTER TABLE public.lecturer_handouts ADD COLUMN kind text NOT NULL DEFAULT 'link' CHECK (kind IN ('link','pdf','video'));
ALTER TABLE public.lecturer_handouts ADD COLUMN file_path text NOT NULL DEFAULT '';
ALTER TABLE public.lecturer_handouts DROP CONSTRAINT IF EXISTS lecturer_handouts_link_url_check;
ALTER TABLE public.lecturer_handouts ADD CONSTRAINT lecturer_handouts_source_check CHECK (
  (kind = 'pdf' AND file_path <> '' AND file_path LIKE (author_id::text || '/%')) OR (kind <> 'pdf' AND link_url ~* '^https://'));

CREATE POLICY "lecturers upload materials" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course-materials' AND public.is_lecturer() AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "read shared materials" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'course-materials' AND ((storage.foldername(name))[1] = auth.uid()::text
  OR EXISTS (SELECT 1 FROM public.lecturer_handouts h WHERE h.file_path = name)));
CREATE POLICY "lecturers delete own materials" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'course-materials' AND (storage.foldername(name))[1] = auth.uid()::text);