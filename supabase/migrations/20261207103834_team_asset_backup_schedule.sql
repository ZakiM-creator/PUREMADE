create function public.team_asset_backup_snapshot()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with assets as (
    select * from public.team_assets
    where deleted_at is null or deleted_at > now() - interval '30 days'
  )
  select jsonb_build_object(
    'captured_at', now(),
    'assets', coalesce((select jsonb_agg(to_jsonb(a) order by id) from assets a), '[]'::jsonb),
    'versions', coalesce((select jsonb_agg(to_jsonb(v) order by v.asset_id, v.version)
      from public.team_asset_versions v join assets a on a.id = v.asset_id), '[]'::jsonb)
  );
$$;
revoke all on function public.team_asset_backup_snapshot() from public, anon, authenticated;
grant execute on function public.team_asset_backup_snapshot() to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Vault values are supplied during deployment. No credentials are stored in the migration.
select cron.schedule('puremade-team-assets-daily-backup', '0 19 * * *', $job$
  select net.http_post(
    url := endpoint.decrypted_secret,
    headers := jsonb_build_object('x-asset-backup-key', credential.decrypted_secret),
    timeout_milliseconds := 120000
  )
  from vault.decrypted_secrets endpoint cross join vault.decrypted_secrets credential
  where endpoint.name = 'puremade_asset_backup_url' and credential.name = 'puremade_asset_backup_key';
$job$);
