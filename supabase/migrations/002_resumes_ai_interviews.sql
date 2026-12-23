-- ─────────────────────────────────────────────────────────────────────────────
--  002 — CV files, AI matching and interviews. Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

-- Job criteria the AI matches resumes against.
alter table public.jobs add column if not exists requirements text not null default '';

-- Resume file + AI assessment on each candidate.
alter table public.candidates add column if not exists resume_path text;
alter table public.candidates add column if not exists resume_name text;
alter table public.candidates add column if not exists ai_status text not null default 'none'
  check (ai_status in ('none', 'done', 'error'));
alter table public.candidates add column if not exists ai_scored_at timestamptz;
-- [{ "job_id": uuid, "score": int, "reason": {tr,en} }] — every open role, best first.
alter table public.candidates add column if not exists ai_matches jsonb not null default '[]';

-- ── Interviews ───────────────────────────────────────────────────────────────
create table if not exists public.interviews (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  candidate_id  uuid not null references public.candidates (id) on delete cascade,
  job_id        uuid references public.jobs (id) on delete set null,
  starts_at     timestamptz not null,
  duration_min  int not null default 45 check (duration_min between 10 and 480),
  mode          text not null default 'online' check (mode in ('online', 'onsite', 'phone')),
  location      text not null default '',
  interviewer   text not null default '',
  notes         text not null default '',
  created_at    timestamptz not null default now()
);

create index if not exists interviews_owner_idx on public.interviews (owner_id, starts_at);
create index if not exists interviews_candidate_idx on public.interviews (candidate_id);

alter table public.interviews enable row level security;

drop policy if exists "own interviews" on public.interviews;
create policy "own interviews" on public.interviews
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ── Resume storage: private bucket, one folder per user (<uid>/...) ──────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes', 'resumes', false, 10485760,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "resumes: read own" on storage.objects;
create policy "resumes: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "resumes: upload own" on storage.objects;
create policy "resumes: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "resumes: update own" on storage.objects;
create policy "resumes: update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "resumes: delete own" on storage.objects;
create policy "resumes: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Criteria for the sample roles (new accounts + already-seeded ones) ───────
create or replace function public.sample_requirements(title text) returns text
language sql immutable as $$
  select case title
    when 'Senior Frontend Engineer' then 'En az 5 yıl frontend deneyimi; React ve TypeScript ileri seviye; tasarım sistemi kurmuş ya da yönetmiş olmak; performans ve erişilebilirlik bilgisi; ekip içinde mentorluk.'
    when 'Product Designer' then 'En az 4 yıl ürün tasarımı; B2B SaaS akışları; Figma ile prototipleme; kullanıcı araştırması yürütmüş olmak; tasarım sistemi deneyimi artı.'
    when 'Backend Engineer' then 'En az 4 yıl backend deneyimi; Go veya Node.js; PostgreSQL ve veri modelleme; dağıtık sistemler ve kuyruk yapıları; test ve gözlemlenebilirlik alışkanlığı.'
    when 'Growth Marketer' then 'En az 4 yıl büyüme pazarlaması; ücretli edinim (Google, Meta, LinkedIn); analitik ve A/B testi; B2B SaaS deneyimi; içerik stratejisi artı.'
    when 'Customer Success Lead' then 'En az 5 yıl müşteri başarısı; ekip yönetimi; B2B SaaS hesap yönetimi; yenileme ve genişleme hedefleri; güçlü iletişim.'
    else ''
  end
$$;

update public.jobs set requirements = public.sample_requirements(title)
where requirements = '' and public.sample_requirements(title) <> '';

-- New accounts: fill criteria right after the sample workspace is created.
create or replace function public.fill_sample_requirements() returns trigger
language plpgsql as $$
begin
  if new.requirements = '' then
    new.requirements := public.sample_requirements(new.title);
  end if;
  return new;
end $$;

drop trigger if exists jobs_sample_requirements on public.jobs;
create trigger jobs_sample_requirements before insert on public.jobs
  for each row execute function public.fill_sample_requirements();
