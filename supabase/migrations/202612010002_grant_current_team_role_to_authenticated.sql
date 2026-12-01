-- The authenticated profile RLS policies call this helper to identify
-- the current user's team role. Keep anonymous execution revoked.
grant execute on function public.current_team_role() to authenticated;
