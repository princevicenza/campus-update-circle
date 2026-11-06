create policy "admins_delete_post_images"
on storage.objects for delete to authenticated
using (bucket_id = 'post-images' and public.is_admin());