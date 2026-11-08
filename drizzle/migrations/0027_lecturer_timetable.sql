CREATE OR REPLACE FUNCTION public.is_class_rep()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('class_rep','lecturer','admin'))
$function$;
CREATE OR REPLACE FUNCTION public.is_lecturer()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lecturer')
$function$;
GRANT EXECUTE ON FUNCTION public.is_lecturer() TO authenticated;