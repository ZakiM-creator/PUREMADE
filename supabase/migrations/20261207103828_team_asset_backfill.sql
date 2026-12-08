create function asset_private.legacy_filename(path text) returns text
language plpgsql immutable set search_path = '' as $$
declare raw text := substr(path, 38);
begin
  if raw ~ '^u-([0-9a-f]{2})+\.(jpe?g|png|pdf)$' then
    return convert_from(decode(split_part(substr(raw, 3), '.', 1), 'hex'), 'UTF8');
  end if;
  return raw;
exception when character_not_in_repertoire or untranslatable_character then
  return raw;
end;
$$;
revoke all on function asset_private.legacy_filename(text) from public;

with added as (
  insert into public.team_assets (id, name, category, file_path, file_name, created_by, created_by_name,
    updated_by, updated_by_name, created_at, updated_at)
  select o.id, left(asset_private.legacy_filename(o.name), 200),
    case when o.name ~* '\.pdf$' then 'Dokumen' else 'Foto' end,
    o.name, asset_private.legacy_filename(o.name), p.auth_user_id, p.display_name,
    p.auth_user_id, p.display_name, coalesce(o.created_at, now()), coalesce(o.updated_at, o.created_at, now())
  from storage.objects o
  left join public.profiles p on p.auth_user_id::text = o.owner_id
  where o.bucket_id = 'team-assets' and o.name ~ '^[0-9a-f-]{36}_.+'
  returning *
)
insert into public.team_asset_versions (asset_id, version, action, actor_id, actor_name, changed_at, after_data)
select id, version, 'import', created_by, created_by_name, created_at, to_jsonb(added) from added;
