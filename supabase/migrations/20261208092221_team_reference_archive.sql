alter table public.design_requests add column approved_at timestamptz;
grant select (approved_at) on public.design_requests to authenticated;

create function public.stamp_design_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.approved_at := now();
  return new;
end;
$$;
revoke execute on function public.stamp_design_approval() from public, anon, authenticated;

create trigger stamp_design_approval
before update of review_state, final_file on public.design_requests
for each row
when (new.review_state = 'approved' and new.final_file is not null and old.final_file is null)
execute function public.stamp_design_approval();

create view public.team_design_archive with (security_invoker = true) as
select r.id, r.title, r.design_type, p.display_name as designer,
       r.approved_at, r.submitted_at, r.final_file
from public.design_requests r
left join public.profiles p on p.auth_user_id = r.submitted_by
where r.review_state = 'approved' and r.final_file is not null;

revoke all on public.team_design_archive from public, anon, authenticated;
grant select on public.team_design_archive to authenticated;

create policy "Team can read approved final files"
on storage.objects for select to authenticated
using (
  bucket_id = 'design-request-finals'
  and (select public.current_team_role()) in ('admin', 'member')
  and exists (
    select 1 from public.design_requests r
    where r.id::text = (storage.foldername(objects.name))[1]
      and r.review_state = 'approved'
      and (r.final_file ->> 'path') = objects.name
  )
);

create table public.team_reference_links (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  category text not null check (char_length(btrim(category)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 1000),
  owner_name text not null check (char_length(btrim(owner_name)) between 1 and 120),
  url text not null check (char_length(url) <= 2048 and url ~* '^https?://[^[:space:]]+$'),
  request_id uuid references public.design_requests(id) on delete set null,
  asset_id uuid references public.team_assets(id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create index team_reference_links_request_idx on public.team_reference_links(request_id);
create index team_reference_links_asset_idx on public.team_reference_links(asset_id);
alter table public.team_reference_links enable row level security;
revoke all on public.team_reference_links from public, anon, authenticated;
grant select, delete on public.team_reference_links to authenticated;
grant insert (name, category, description, owner_name, url, request_id, asset_id),
      update (name, category, description, owner_name, url, request_id, asset_id)
on public.team_reference_links to authenticated;

create policy "Team can read links" on public.team_reference_links for select to authenticated
using ((select public.current_team_role()) in ('admin', 'member'));
create policy "Team can add links" on public.team_reference_links for insert to authenticated
with check ((select public.current_team_role()) in ('admin', 'member') and created_by = (select auth.uid()));
create policy "Link creator or admin can update" on public.team_reference_links for update to authenticated
using ((select public.current_team_role()) = 'admin'
       or ((select public.current_team_role()) = 'member' and created_by = (select auth.uid())))
with check ((select public.current_team_role()) = 'admin'
            or ((select public.current_team_role()) = 'member' and created_by = (select auth.uid())));
create policy "Link creator or admin can delete" on public.team_reference_links for delete to authenticated
using ((select public.current_team_role()) = 'admin'
       or ((select public.current_team_role()) = 'member' and created_by = (select auth.uid())));
