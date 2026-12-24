-- ─────────────────────────────────────────────────────────────────────────────
--  006 — İşlem kaydı ve Supabase güvenlik uyarıları. Safe to re-run.
--  Supabase > SQL Editor'e yapıştırıp Run.
-- ─────────────────────────────────────────────────────────────────────────────

-- Row rules ask for the account id once per query, not once per row.
alter policy "own jobs" on public.jobs using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
alter policy "own candidates" on public.candidates using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
alter policy "own interviews" on public.interviews using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
alter policy "own company profile" on public.company_profiles using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
alter policy "own seed marker" on public.workspace_seeds using (user_id = (select auth.uid()));

-- Functions no longer depend on the caller's search_path.
alter function public.touch_updated_at() set search_path = '';
alter function public.sample_requirements(text) set search_path = '';
alter function public.sample_description(text) set search_path = '';
alter function public.fill_sample_requirements() set search_path = '';

-- Who did what to which candidate, when. Ids only, no personal data. Only the server reaches it;
-- it can add and expire entries, not rewrite them. actor_id is null for applicants and the nightly job.
create table if not exists public.access_log (
  id            bigint generated always as identity primary key,
  at            timestamptz not null default now(),
  owner_id      uuid not null,
  actor_id      uuid,
  action        text not null,
  candidate_id  uuid
);
create index if not exists access_log_owner_idx on public.access_log (owner_id, at desc);
create index if not exists access_log_at_idx on public.access_log (at);
alter table public.access_log enable row level security;
revoke all on public.access_log from anon, authenticated, service_role;
grant select, insert, delete on public.access_log to service_role;
