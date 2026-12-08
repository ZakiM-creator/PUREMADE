alter table public.design_requests add column final_file jsonb
  check (final_file is null or jsonb_typeof(final_file) = 'object');

grant select (final_file) on public.design_requests to authenticated;
grant update (final_file) on public.design_requests to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('design-request-finals', 'design-request-finals', false, 10485760,
  array['image/jpeg', 'image/png', 'application/pdf']);
