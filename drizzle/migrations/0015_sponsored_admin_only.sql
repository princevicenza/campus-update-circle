create or replace function public.only_admin_sets_sponsored()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sponsored is distinct from old.sponsored and not public.is_admin() then
    raise exception 'Only administrators can change the sponsored label.';
  end if;
  return new;
end $$;

drop trigger if exists posts_sponsored_admin_only on public.posts;
create trigger posts_sponsored_admin_only
before update on public.posts
for each row execute function public.only_admin_sets_sponsored();