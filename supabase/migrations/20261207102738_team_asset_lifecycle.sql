create schema if not exists asset_private;
revoke all on schema asset_private from public;
grant usage on schema asset_private to authenticated;

create table public.team_assets (
  id uuid primary key,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category text not null check (category in ('Logo','Foto','Warna','Font','Dokumen','Elemen pendukung')),
  description text not null default '' check (char_length(description) <= 2000),
  usage_terms text not null default '' check (char_length(usage_terms) <= 2000),
  file_path text,
  file_name text,
  created_by uuid,
  created_by_name text,
  updated_by uuid,
  updated_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version integer not null default 1 check (version > 0),
  check ((file_path is null) = (file_name is null))
);

create table public.team_asset_versions (
  asset_id uuid not null references public.team_assets(id),
  version integer not null,
  action text not null check (action in ('import','create','update','delete','restore','revert')),
  actor_id uuid,
  actor_name text,
  changed_at timestamptz not null,
  before_data jsonb,
  after_data jsonb not null,
  primary key (asset_id, version)
);

create index team_assets_recent on public.team_assets (updated_at desc, id);

alter table public.team_assets enable row level security;
alter table public.team_asset_versions enable row level security;
revoke all on public.team_assets, public.team_asset_versions from public, anon, authenticated;
grant select on public.team_assets, public.team_asset_versions to authenticated, service_role;

create policy "Active team can read current assets and admin can read trash"
  on public.team_assets for select to authenticated
  using (
    ((select public.current_team_role()) in ('admin','member') and deleted_at is null)
    or ((select public.current_team_role()) = 'admin' and deleted_at > now() - interval '30 days')
  );

create policy "Team can read the history of visible assets"
  on public.team_asset_versions for select to authenticated
  using (exists (select 1 from public.team_assets where id = asset_id));

create function asset_private.change_asset(
  p_id uuid, p_action text, p_expected_version integer, p_data jsonb, p_restore_version integer
) returns public.team_assets
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  actor_role text;
  actor_name text;
  before_row public.team_assets;
  after_row public.team_assets;
  source_data jsonb := coalesce(p_data, '{}'::jsonb);
  next_file text;
  next_filename text;
  changed timestamptz := clock_timestamp();
begin
  actor_role := public.current_team_role();
  if actor is null or actor_role is null or actor_role not in ('admin','member') then
    raise exception 'Akses tim diperlukan.' using errcode = '42501';
  end if;
  if p_action not in ('create','update','delete','restore','revert') or p_action is null then
    raise exception 'Aksi aset tidak valid.';
  end if;
  if p_action in ('restore','revert') and actor_role <> 'admin' then
    raise exception 'Hanya Admin yang dapat memulihkan aset atau versi.' using errcode = '42501';
  end if;
  select display_name into actor_name from public.profiles where auth_user_id = actor;
  if p_action <> 'create' then
    select * into before_row from public.team_assets where id = p_id for update;
    if not found or before_row.version is distinct from p_expected_version then
      raise exception 'Aset sudah berubah. Muat ulang sebelum menyimpan.' using errcode = '40001';
    end if;
    if p_action = 'restore' then
      if before_row.deleted_at is null or before_row.deleted_at <= changed - interval '30 days' then
        raise exception 'Aset ini sudah tidak tersedia untuk dipulihkan.';
      end if;
    elsif before_row.deleted_at is not null then
      raise exception 'Aset berada di tempat sampah.';
    end if;
  end if;

  if p_action = 'revert' then
    select after_data into source_data from public.team_asset_versions
      where asset_id = p_id and version = p_restore_version;
    if not found then raise exception 'Versi aset tidak ditemukan.'; end if;
  end if;
  if p_action in ('create','update','revert') then
    next_file := nullif(source_data->>'file_path', '');
    next_filename := nullif(source_data->>'file_name', '');
    if next_file is not null and (next_file, next_filename)
        is distinct from (before_row.file_path, before_row.file_name) then
      if not exists (
        select 1 from storage.objects
        where bucket_id = 'team-assets' and name = next_file
          and (p_action = 'revert' or owner_id = actor::text)
      ) then raise exception 'Berkas aset tidak tersedia.'; end if;
    end if;
  end if;

  if p_action = 'create' then
    insert into public.team_assets (id, name, category, description, usage_terms, file_path, file_name,
      created_by, created_by_name, updated_by, updated_by_name, created_at, updated_at)
    values (p_id, btrim(source_data->>'name'), source_data->>'category', coalesce(source_data->>'description',''),
      coalesce(source_data->>'usage_terms',''), next_file, next_filename, actor, actor_name, actor, actor_name, changed, changed)
    returning * into after_row;
  elsif p_action in ('delete','restore') then
    update public.team_assets
    set deleted_at = case when p_action = 'delete' then changed else null end,
        updated_at = changed, updated_by = actor, updated_by_name = actor_name, version = version + 1
    where id = p_id returning * into after_row;
  else
    update public.team_assets
    set name = btrim(source_data->>'name'), category = source_data->>'category',
      description = coalesce(source_data->>'description',''), usage_terms = coalesce(source_data->>'usage_terms',''),
      file_path = next_file, file_name = next_filename, updated_at = changed,
      updated_by = actor, updated_by_name = actor_name, version = version + 1
    where id = p_id returning * into after_row;
  end if;

  insert into public.team_asset_versions (asset_id, version, action, actor_id, actor_name, changed_at, before_data, after_data)
  values (p_id, after_row.version, p_action, actor, actor_name, changed,
    case when p_action = 'create' then null else to_jsonb(before_row) end, to_jsonb(after_row));
  return after_row;
end;
$$;

revoke all on function asset_private.change_asset(uuid,text,integer,jsonb,integer) from public;
grant execute on function asset_private.change_asset(uuid,text,integer,jsonb,integer) to authenticated;

create function public.change_team_asset(
  p_id uuid, p_action text, p_expected_version integer default null,
  p_data jsonb default null, p_restore_version integer default null
) returns public.team_assets language sql security invoker set search_path = '' as $$
  select asset_private.change_asset(p_id,p_action,p_expected_version,p_data,p_restore_version);
$$;
revoke all on function public.change_team_asset(uuid,text,integer,jsonb,integer) from public, anon;
grant execute on function public.change_team_asset(uuid,text,integer,jsonb,integer) to authenticated;

insert into storage.buckets (id, name, public)
values ('team-asset-backups', 'team-asset-backups', false);
