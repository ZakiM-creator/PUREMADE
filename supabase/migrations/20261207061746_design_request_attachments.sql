create table public.design_requests (
  id uuid primary key,
  created_at timestamptz not null default now(),
  requester_name text not null,
  contact text not null,
  unit text not null,
  design_type text not null,
  title text not null,
  needed_on date not null,
  brief text not null,
  material_link text not null,
  attachments jsonb not null default '[]'::jsonb
    check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 5)
);

alter table public.design_requests enable row level security;
revoke all on public.design_requests from public, anon, authenticated;
grant select on public.design_requests to authenticated;
grant select, insert on public.design_requests to service_role;

create policy "Active team can read design requests"
  on public.design_requests for select to authenticated
  using ((select public.current_team_role()) in ('admin', 'member'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('design-request-attachments', 'design-request-attachments', false, 10485760,
  array['image/jpeg', 'image/png', 'application/pdf']);

create policy "Active team can read design request attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'design-request-attachments'
    and (select public.current_team_role()) in ('admin', 'member')
    and exists (
      select 1 from public.design_requests as request
      where request.id::text = (storage.foldername(storage.objects.name))[1]
        and request.attachments @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
    )
  );
