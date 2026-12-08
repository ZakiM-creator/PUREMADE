insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-assets', 'team-assets', false, 10485760,
  array['image/jpeg', 'image/png', 'application/pdf']);

create policy "Active team can read team assets"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'team-assets'
    and (select public.current_team_role()) in ('admin', 'member')
  );

create policy "Active team can upload team assets"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'team-assets'
    and (select public.current_team_role()) in ('admin', 'member')
    and name ~* '^[0-9a-f-]{36}_[^/]+\.(jpe?g|png|pdf)$'
  );
