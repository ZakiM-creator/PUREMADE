-- A timetable document can be used for manual review when assigning duties.
-- Only manually entered classes can be checked automatically for conflicts.
create or replace function public.validate_schedule_duty() returns trigger
language plpgsql set search_path = '' as $$
declare semester_active integer;
begin
  if (select public.current_team_role()) is distinct from 'admin' then
    raise exception 'Hanya admin yang dapat menyusun jadwal piket.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.auth_user_id = new.user_id and p.is_active and p.role = 'member') then
    raise exception 'Anggota tidak aktif atau tidak ditemukan.';
  end if;
  select s.active_semester into semester_active
  from public.schedule_member_settings s
  where s.user_id = new.user_id and (s.is_complete or exists (
    select 1 from public.schedule_documents d
    where d.user_id = s.user_id and d.semester = s.active_semester
  ));
  if semester_active is null then raise exception 'Jadwal kuliah anggota belum dikonfirmasi atau diunggah.'; end if;
  if exists (select 1 from public.schedule_classes c where c.user_id = new.user_id and c.semester = semester_active and c.day = extract(isodow from new.duty_date) and c.start_time < new.end_time and new.start_time < c.end_time) then
    raise exception 'Jadwal piket bertabrakan dengan jadwal kuliah.';
  end if;
  return new;
end $$;
