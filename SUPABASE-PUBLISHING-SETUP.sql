-- MENTOR ONLINE TECH: secure static website publishing.
-- Run this complete script in Supabase Dashboard -> SQL Editor -> New query.
-- Customers can manage only their own project rows and their own published-site folder.

begin;
alter table public.projects enable row level security;
grant usage on schema public to authenticated;
grant select, insert, update on table public.projects to authenticated;

drop policy if exists "Customers can create own projects" on public.projects;
create policy "Customers can create own projects"
on public.projects for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Customers can read own projects" on public.projects;
create policy "Customers can read own projects"
on public.projects for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Customers update own project publication" on public.projects;
drop policy if exists "Customers can update own projects" on public.projects;
create policy "Customers can update own projects"
on public.projects for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'published-sites', 'published-sites', true, 5242880,
  array['text/html','text/css','text/javascript','application/javascript','image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','font/woff','font/woff2']
)
on conflict (id) do update
set public = true, file_size_limit = 5242880,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Customers upload own published site files" on storage.objects;
create policy "Customers upload own published site files"
on storage.objects for insert to authenticated
with check (bucket_id = 'published-sites' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Customers read own published site files" on storage.objects;
create policy "Customers read own published site files"
on storage.objects for select to authenticated
using (bucket_id = 'published-sites' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Customers update own published site files" on storage.objects;
create policy "Customers update own published site files"
on storage.objects for update to authenticated
using (bucket_id = 'published-sites' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'published-sites' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Customers delete own published site files" on storage.objects;
create policy "Customers delete own published site files"
on storage.objects for delete to authenticated
using (bucket_id = 'published-sites' and (storage.foldername(name))[1] = auth.uid()::text);

alter table public.projects
  add column if not exists published_url text,
  add column if not exists published_at timestamptz;
commit;
