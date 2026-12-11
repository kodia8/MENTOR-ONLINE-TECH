-- MENTOR ONLINE TECH: allow each signed-in customer to create and read only their own projects.
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.

alter table public.projects enable row level security;

drop policy if exists "Customers can create own projects" on public.projects;
create policy "Customers can create own projects"
on public.projects
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Customers can read own projects" on public.projects;
create policy "Customers can read own projects"
on public.projects
for select
to authenticated
using (auth.uid() = user_id);
