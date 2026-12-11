-- A member explicitly confirms the current semester, including an empty timetable.
create table public.schedule_member_settings (
  user_id uuid primary key references public.profiles(auth_user_id) on delete cascade,
  active_semester integer not null check (active_semester between 1 and 14),
  is_complete boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.schedule_classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(auth_user_id) on delete cascade,
  semester integer not null check (semester between 1 and 14),
  course text not null check (length(trim(course)) between 1 and 150),
  day smallint not null check (day between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (start_time < end_time)
);
create table public.schedule_duties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(auth_user_id) on delete cascade,
  duty_date date not null,
  start_time time not null,
  end_time time not null,
  notes text not null default '' check (length(notes) <= 300),
  check (start_time < end_time)
);
create table public.schedule_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(auth_user_id) on delete cascade,
  semester integer not null check (semester between 1 and 14),
  file_path text not null unique,
  file_name text not null,
  created_at timestamptz not null default now(),
  check (split_part(file_path, '/', 1) = user_id::text)
);

alter table public.schedule_member_settings enable row level security;
alter table public.schedule_classes enable row level security;
alter table public.schedule_duties enable row level security;
alter table public.schedule_documents enable row level security;
revoke all on public.schedule_member_settings, public.schedule_classes, public.schedule_duties, public.schedule_documents from anon, authenticated;
grant select, insert, update, delete on public.schedule_member_settings, public.schedule_classes, public.schedule_duties, public.schedule_documents to authenticated;

create policy settings_read on public.schedule_member_settings for select to authenticated using ((select public.current_team_role()) in ('admin','member'));
create policy settings_own on public.schedule_member_settings for all to authenticated using ((select public.current_team_role()) = 'member' and user_id = (select auth.uid())) with check ((select public.current_team_role()) = 'member' and user_id = (select auth.uid()));
create policy classes_read on public.schedule_classes for select to authenticated using ((select public.current_team_role()) in ('admin','member'));
create policy classes_own on public.schedule_classes for all to authenticated using ((select public.current_team_role()) = 'member' and user_id = (select auth.uid())) with check ((select public.current_team_role()) = 'member' and user_id = (select auth.uid()));
create policy duties_read on public.schedule_duties for select to authenticated using ((select public.current_team_role()) in ('admin','member'));
create policy duties_admin on public.schedule_duties for all to authenticated using ((select public.current_team_role()) = 'admin') with check ((select public.current_team_role()) = 'admin');
create policy documents_read on public.schedule_documents for select to authenticated using ((select public.current_team_role()) in ('admin','member'));
create policy documents_own on public.schedule_documents for all to authenticated using ((select public.current_team_role()) = 'member' and user_id = (select auth.uid())) with check ((select public.current_team_role()) = 'member' and user_id = (select auth.uid()));

create function public.invalidate_schedule_confirmation() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.schedule_member_settings set is_complete = false, updated_at = now()
  where (tg_op <> 'DELETE' and user_id = new.user_id and active_semester = new.semester)
     or (tg_op <> 'INSERT' and user_id = old.user_id and active_semester = old.semester);
  return coalesce(new, old);
end $$;
create trigger invalidate_schedule_confirmation after insert or update or delete on public.schedule_classes for each row execute function public.invalidate_schedule_confirmation();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('schedule-documents', 'schedule-documents', false, 10485760, array['application/pdf','image/jpeg','image/png']);
create policy schedule_files_read on storage.objects for select to authenticated using (bucket_id = 'schedule-documents' and (select public.current_team_role()) in ('admin','member'));
create policy schedule_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'schedule-documents' and (select public.current_team_role()) = 'member' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy schedule_files_delete on storage.objects for delete to authenticated using (bucket_id = 'schedule-documents' and (select public.current_team_role()) = 'member' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Check writes at the database too, so direct API calls cannot bypass conflicts.
create function public.validate_schedule_duty() returns trigger language plpgsql set search_path = '' as $$
declare semester_active integer;
begin
  if (select public.current_team_role()) is distinct from 'admin' then
    raise exception 'Hanya admin yang dapat menyusun jadwal piket.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.auth_user_id = new.user_id and p.is_active and p.role = 'member') then
    raise exception 'Anggota tidak aktif atau tidak ditemukan.';
  end if;
  select s.active_semester into semester_active from public.schedule_member_settings s where s.user_id = new.user_id and s.is_complete;
  if semester_active is null then raise exception 'Jadwal kuliah anggota belum lengkap.'; end if;
  if exists (select 1 from public.schedule_classes c where c.user_id = new.user_id and c.semester = semester_active and c.day = extract(isodow from new.duty_date) and c.start_time < new.end_time and new.start_time < c.end_time) then
    raise exception 'Jadwal piket bertabrakan dengan jadwal kuliah.';
  end if;
  return new;
end $$;
create trigger validate_schedule_duty before insert or update on public.schedule_duties for each row execute function public.validate_schedule_duty();
