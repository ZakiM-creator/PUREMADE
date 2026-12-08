alter table public.design_requests
  add column access_code_hash text
  check (access_code_hash ~ '^[0-9a-f]{64}$');

revoke select on public.design_requests from authenticated;
grant select (
  id, created_at, requester_name, contact, unit, design_type, title,
  needed_on, brief, material_link, attachments
) on public.design_requests to authenticated;
