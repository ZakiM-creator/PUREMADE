alter table public.design_requests
  add column review_state text not null default 'waiting' check (review_state in ('waiting', 'submitted', 'revision', 'approved')),
  add column draft_file jsonb check (draft_file is null or jsonb_typeof(draft_file) = 'object'),
  add column revision_note text not null default '' check (char_length(revision_note) <= 2000),
  add column review_version integer not null default 0,
  add column submitted_at timestamptz,
  add column submitted_by uuid references auth.users(id) on delete set null;

update public.design_requests set review_state = 'approved' where final_file is not null;
grant select (review_state, draft_file, revision_note, review_version, submitted_at, submitted_by)
  on public.design_requests to authenticated;
grant update (review_state, draft_file, revision_note, review_version, submitted_at, submitted_by)
  on public.design_requests to service_role;
