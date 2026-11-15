CREATE TABLE public.lecturer_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  course_code text NOT NULL CHECK (char_length(course_code) BETWEEN 2 AND 20),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  department text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  mode text NOT NULL DEFAULT 'flexible' CHECK (mode IN ('flexible','window','live')),
  duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 1 AND 600),
  starts_at timestamptz,
  ends_at timestamptz,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  show_results boolean NOT NULL DEFAULT true,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lecturer_assessments TO authenticated;
GRANT ALL ON public.lecturer_assessments TO service_role;
ALTER TABLE public.lecturer_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authors read own assessments" ON public.lecturer_assessments FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "lecturers create assessments" ON public.lecturer_assessments FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND public.is_lecturer());
CREATE POLICY "authors update assessments" ON public.lecturer_assessments FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
CREATE POLICY "authors delete assessments" ON public.lecturer_assessments FOR DELETE TO authenticated USING (author_id = auth.uid() OR public.is_admin());

CREATE OR REPLACE FUNCTION public.validate_assessment() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF jsonb_typeof(new.questions) <> 'array' OR jsonb_array_length(new.questions) > 300 THEN RAISE EXCEPTION 'Questions must be a list of up to 300'; END IF;
  IF new.mode IN ('window','live') AND (new.starts_at IS NULL OR new.ends_at IS NULL OR new.ends_at <= new.starts_at) THEN
    RAISE EXCEPTION 'Set a start and end time that comes after it'; END IF;
  RETURN new;
END; $$;
CREATE TRIGGER validate_assessment BEFORE INSERT OR UPDATE ON public.lecturer_assessments FOR EACH ROW EXECUTE FUNCTION public.validate_assessment();

CREATE TABLE public.assessment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.lecturer_assessments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  student_name text NOT NULL DEFAULT '',
  picks jsonb NOT NULL DEFAULT '[]'::jsonb,
  score integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  percent integer NOT NULL DEFAULT 0,
  grade text NOT NULL DEFAULT '',
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline timestamptz NOT NULL,
  submitted_at timestamptz,
  UNIQUE (assessment_id, student_id)
);
GRANT SELECT ON public.assessment_submissions TO authenticated;
GRANT ALL ON public.assessment_submissions TO service_role;
ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "students read own submissions" ON public.assessment_submissions FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "authors read submissions" ON public.assessment_submissions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.lecturer_assessments a WHERE a.id = assessment_id AND a.author_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.my_assessments() RETURNS TABLE(id uuid, course_code text, title text, author_name text, mode text, duration_minutes integer, starts_at timestamptz, ends_at timestamptz, question_count integer, status text, percent integer, grade text, show_results boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT a.id, a.course_code, a.title, a.author_name, a.mode, a.duration_minutes, a.starts_at, a.ends_at, jsonb_array_length(a.questions),
    CASE WHEN s.submitted_at IS NOT NULL OR (s.id IS NOT NULL AND s.deadline < now()) THEN 'done' WHEN s.id IS NOT NULL THEN 'in_progress' ELSE 'not_started' END,
    CASE WHEN a.show_results THEN s.percent END, CASE WHEN a.show_results THEN s.grade END, a.show_results
  FROM public.lecturer_assessments a LEFT JOIN public.assessment_submissions s ON s.assessment_id = a.id AND s.student_id = auth.uid()
  WHERE a.published AND public.reaches_me(a.department, '{}', a.level)
  ORDER BY coalesce(a.starts_at, a.created_at) DESC LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION public.start_assessment(_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.lecturer_assessments; s public.assessment_submissions; dl timestamptz; nm text;
BEGIN
  SELECT * INTO a FROM public.lecturer_assessments WHERE id = _id AND published;
  IF a.id IS NULL OR NOT public.reaches_me(a.department, '{}', a.level) THEN RAISE EXCEPTION 'Test not found'; END IF;
  SELECT * INTO s FROM public.assessment_submissions WHERE assessment_id = _id AND student_id = auth.uid();
  IF s.id IS NOT NULL THEN
    IF s.submitted_at IS NOT NULL OR s.deadline < now() THEN RAISE EXCEPTION 'You have already taken this test'; END IF;
  ELSE
    IF a.starts_at IS NOT NULL AND now() < a.starts_at THEN RAISE EXCEPTION 'This test has not opened yet'; END IF;
    IF a.ends_at IS NOT NULL AND now() > a.ends_at THEN RAISE EXCEPTION 'This test has closed'; END IF;
    dl := CASE WHEN a.mode = 'live' THEN a.ends_at ELSE now() + make_interval(mins => a.duration_minutes) END;
    IF a.ends_at IS NOT NULL AND dl > a.ends_at THEN dl := a.ends_at; END IF;
    SELECT display_name INTO nm FROM public.profiles WHERE id = auth.uid();
    INSERT INTO public.assessment_submissions(assessment_id, student_id, student_name, deadline, total)
      VALUES (_id, auth.uid(), coalesce(nm,''), dl, jsonb_array_length(a.questions)) RETURNING * INTO s;
  END IF;
  RETURN jsonb_build_object('deadline', s.deadline, 'title', a.title, 'course_code', a.course_code,
    'questions', (SELECT coalesce(jsonb_agg(jsonb_build_object('q', q->'q', 'options', q->'options') ORDER BY i), '[]') FROM jsonb_array_elements(a.questions) WITH ORDINALITY t(q, i)));
END; $$;

CREATE OR REPLACE FUNCTION public.submit_assessment(_id uuid, _picks jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.lecturer_assessments; s public.assessment_submissions; n int; c int := 0; i int; p int; g text;
BEGIN
  SELECT * INTO a FROM public.lecturer_assessments WHERE id = _id;
  SELECT * INTO s FROM public.assessment_submissions WHERE assessment_id = _id AND student_id = auth.uid();
  IF s.id IS NULL THEN RAISE EXCEPTION 'Start the test first'; END IF;
  IF s.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Already submitted'; END IF;
  IF now() > s.deadline + interval '90 seconds' THEN _picks := '[]'::jsonb; END IF;
  n := jsonb_array_length(a.questions);
  FOR i IN 0..n-1 LOOP
    IF jsonb_typeof(_picks->i) = 'number' AND (_picks->>i)::int = (a.questions->i->>'answer')::int THEN c := c + 1; END IF;
  END LOOP;
  p := CASE WHEN n > 0 THEN round(c * 100.0 / n) ELSE 0 END;
  g := CASE WHEN p >= 70 THEN 'A' WHEN p >= 60 THEN 'B' WHEN p >= 50 THEN 'C' WHEN p >= 45 THEN 'D' WHEN p >= 40 THEN 'E' ELSE 'F' END;
  UPDATE public.assessment_submissions SET picks = _picks, score = c, total = n, percent = p, grade = g, submitted_at = now() WHERE id = s.id;
  IF a.show_results THEN RETURN jsonb_build_object('score', c, 'total', n, 'percent', p, 'grade', g, 'questions', a.questions, 'picks', _picks); END IF;
  RETURN jsonb_build_object('hidden', true);
END; $$;

CREATE OR REPLACE FUNCTION public.my_assessment_review(_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object('score', s.score, 'total', s.total, 'percent', s.percent, 'grade', s.grade, 'questions', a.questions, 'picks', s.picks)
  FROM public.lecturer_assessments a JOIN public.assessment_submissions s ON s.assessment_id = a.id AND s.student_id = auth.uid()
  WHERE a.id = _id AND a.show_results AND (s.submitted_at IS NOT NULL OR s.deadline < now());
$$;

REVOKE ALL ON FUNCTION public.my_assessments() FROM public, anon;
REVOKE ALL ON FUNCTION public.start_assessment(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.submit_assessment(uuid, jsonb) FROM public, anon;
REVOKE ALL ON FUNCTION public.my_assessment_review(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_assessments() TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_assessment(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_assessment(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_assessment_review(uuid) TO authenticated;