-- Keep profiles available to authenticated app users and the server-side
-- username sign-in function, without granting table access to anonymous users.
revoke all on table public.profiles from anon, authenticated, service_role;

grant select on table public.profiles to authenticated;
grant update (display_name, is_active, role) on table public.profiles to authenticated;
grant select on table public.profiles to service_role;
