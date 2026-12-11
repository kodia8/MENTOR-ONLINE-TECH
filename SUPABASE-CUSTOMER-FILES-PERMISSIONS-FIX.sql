-- MENTOR ONLINE TECH: fix private customer project-file permissions.
-- Run this entire script once in Supabase SQL Editor.
-- It keeps customer-files PRIVATE and limits every operation to the signed-in
-- customer's own folder: <auth-user-id>/<project-id>/<filename>.

insert into storage.buckets (id, name, public, file_size_limit)
values ('customer-files', 'customer-files', false, 5242880)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880;

drop policy if exists "Customers upload own project files" on storage.objects;
create policy "Customers upload own project files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'customer-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers read own project files" on storage.objects;
create policy "Customers read own project files"
on storage.objects for select to authenticated
using (
  bucket_id = 'customer-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers update own project files" on storage.objects;
create policy "Customers update own project files"
on storage.objects for update to authenticated
using (
  bucket_id = 'customer-files'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'customer-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers delete own project files" on storage.objects;
create policy "Customers delete own project files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'customer-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);
