ALTER TABLE public.profiles ALTER COLUMN display_name SET DEFAULT '';
CREATE OR REPLACE FUNCTION public.create_student_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.profiles(id,display_name,account_type) VALUES (new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),nullif(trim(new.raw_user_meta_data->>'full_name'),''),nullif(trim(new.raw_user_meta_data->>'name'),''),''),80),
    CASE WHEN new.raw_user_meta_data->>'account_type'='lecturer' THEN 'lecturer' ELSE 'student' END);
  RETURN new;
END; $$;