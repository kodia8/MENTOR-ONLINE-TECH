-- MENTOR ONLINE TECH: public static website publishing.
-- Run once in Supabase SQL Editor. This creates a separate PUBLIC bucket for published websites.
-- Customers can upload/manage only files inside their own user-id folder.
-- Anyone can view published files by their public URL.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'published-sites',
  'published-sites',
  true,
  5242880,
  array['text/html','text/css','text/javascript','application/javascript','image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','font/woff','font/woff2']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Customers upload own published site files" on storage.objects;
create policy "Customers upload own published site files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'published-sites'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers read own published site files" on storage.objects;
create policy "Customers read own published site files"
on storage.objects for select to authenticated
using (
  bucket_id = 'published-sites'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers update own published site files" on storage.objects;
create policy "Customers update own published site files"
on storage.objects for update to authenticated
using (
  bucket_id = 'published-sites'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'published-sites'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Customers delete own published site files" on storage.objects;
create policy "Customers delete own published site files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'published-sites'
  and (storage.foldername(name))[1] = auth.uid()::text
);
