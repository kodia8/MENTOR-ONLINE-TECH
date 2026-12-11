-- MENTOR ONLINE TECH: repair both SQL privileges and row-level security for customer projects.
-- Run this complete script in Supabase Dashboard -> SQL Editor -> New query.
-- Customers can create and read only rows whose user_id matches their signed-in account.

begin;

alter table public.projects enable row level security;

-- Table/schema privileges are separate from RLS policies.
grant usage on schema public to authenticated;
grant select, insert on table public.projects to authenticated;

-- Recreate the customer policies safely.
drop policy if exists "Customers can create own projects" on public.projects;
drop policy if exists "Customers can read own projects" on public.projects;

create policy "Customers can create own projects"
on public.projects
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Customers can read own projects"
on public.projects
for select
to authenticated
using (auth.uid() = user_id);

commit;
