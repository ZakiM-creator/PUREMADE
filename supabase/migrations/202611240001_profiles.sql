create table if not exists public.profiles (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 32),
  display_name text not null check (char_length(display_name) between 1 and 100),
  role text not null check (role in ('admin', 'member')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.current_team_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.auth_user_id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

revoke all on function public.current_team_role() from PUBLIC, anon;
grant execute on function public.current_team_role() to authenticated;

alter table public.profiles enable row level security;

create policy "team members can read active profiles"
  on public.profiles for select to authenticated
  using (public.current_team_role() in ('admin', 'member'));

create policy "admins can update profiles"
  on public.profiles for update to authenticated
  using (public.current_team_role() = 'admin')
  with check (public.current_team_role() = 'admin');

grant select on public.profiles to authenticated;
grant update (display_name, is_active, role) on public.profiles to authenticated;
