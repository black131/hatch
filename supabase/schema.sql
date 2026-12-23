-- ─────────────────────────────────────────────────────────────────────────────
--  İk-Mete — database schema (Supabase / Postgres)
--
--  Run once in the Supabase SQL Editor (or via the Management API). Safe to
--  re-run: everything is "if not exists" / "or replace".
--
--  Every row belongs to the user who created it (owner_id = auth.uid()) and
--  Row Level Security keeps each account's workspace private. New accounts get
--  a sample workspace via seed_demo_workspace(), called once by the app.
--
--  Then apply supabase/migrations/*.sql in order (CV storage, AI matching,
--  interviews).
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.jobs (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null,
  dept       jsonb not null default '{"tr":"","en":""}',
  location   jsonb not null default '{"tr":"","en":""}',
  type       jsonb not null default '{"tr":"Tam zamanlı","en":"Full-time"}',
  status     text not null default 'open' check (status in ('open', 'interviewing', 'paused', 'closed')),
  opened_at  timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_id      uuid references public.jobs (id) on delete set null,
  name        text not null,
  email       text not null default '',
  role        text not null default '',
  stage       text not null default 'applied' check (stage in ('applied', 'screening', 'interview', 'offer', 'hired')),
  score       int  not null default 0 check (score between 0 and 100),
  source      text not null default 'inbound' check (source in ('careers', 'linkedin', 'referral', 'inbound', 'agency')),
  applied_at  timestamptz not null default now(),
  location    text not null default '',
  experience  text not null default '',
  summary     jsonb not null default '{"tr":"","en":""}',
  skills      jsonb not null default '[]',
  notes       jsonb not null default '[]',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists jobs_owner_idx on public.jobs (owner_id);
create index if not exists candidates_owner_idx on public.candidates (owner_id);
create index if not exists candidates_job_idx on public.candidates (job_id);

-- Which accounts already received the sample workspace (so it's seeded once).
create table if not exists public.workspace_seeds (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  seeded_at timestamptz not null default now()
);

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table public.jobs enable row level security;
alter table public.candidates enable row level security;
alter table public.workspace_seeds enable row level security;

drop policy if exists "own jobs" on public.jobs;
create policy "own jobs" on public.jobs
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "own candidates" on public.candidates;
create policy "own candidates" on public.candidates
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "own seed marker" on public.workspace_seeds;
create policy "own seed marker" on public.workspace_seeds
  for select to authenticated
  using (user_id = auth.uid());

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists candidates_touch on public.candidates;
create trigger candidates_touch before update on public.candidates
  for each row execute function public.touch_updated_at();

-- ── Sample workspace for new accounts ────────────────────────────────────────
create or replace function public.seed_demo_workspace() returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  j1 uuid; j2 uuid; j3 uuid; j4 uuid;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;

  insert into workspace_seeds (user_id) values (uid) on conflict do nothing;
  if not found then
    return false; -- already seeded once
  end if;

  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Senior Frontend Engineer', '{"tr":"Mühendislik","en":"Engineering"}', '{"tr":"Uzaktan · Türkiye","en":"Remote · Turkey"}', 'interviewing', now() - interval '30 days')
    returning id into j1;
  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Product Designer', '{"tr":"Tasarım","en":"Design"}', '{"tr":"İstanbul / Hibrit","en":"Istanbul / Hybrid"}', 'interviewing', now() - interval '34 days')
    returning id into j2;
  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Backend Engineer', '{"tr":"Mühendislik","en":"Engineering"}', '{"tr":"Uzaktan · AB","en":"Remote · EU"}', 'open', now() - interval '21 days')
    returning id into j3;
  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Growth Marketer', '{"tr":"Pazarlama","en":"Marketing"}', '{"tr":"Uzaktan","en":"Remote"}', 'open', now() - interval '19 days')
    returning id into j4;
  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Customer Success Lead', '{"tr":"Müşteri","en":"Customer"}', '{"tr":"Ankara","en":"Ankara"}', 'paused', now() - interval '52 days');

  insert into candidates (owner_id, job_id, name, email, role, stage, score, source, applied_at, location, experience, summary, skills, notes) values
    (uid, j1, 'Maya Rodriguez', 'maya.rodriguez@gmail.com', 'Senior Frontend Engineer', 'interview', 94, 'referral', now() - interval '13 days', 'Austin, TX', '8 yrs',
     '{"tr":"8 yıllık deneyimli, React/TypeScript ve tasarım sistemlerinde güçlü; iki SaaS ürününü sıfırdan ölçeklendirmiş.","en":"8-year veteran strong in React/TypeScript and design systems; scaled two SaaS products from zero."}',
     '[{"label":{"tr":"React / TS","en":"React / TS"},"value":96},{"label":{"tr":"Sistem tasarımı","en":"System design"},"value":90},{"label":{"tr":"Liderlik","en":"Leadership"},"value":88},{"label":{"tr":"İletişim","en":"Communication"},"value":95}]',
     jsonb_build_array(jsonb_build_object('who','Alex Jordan','at',now() - interval '11 days','text','{"tr":"Telefon eleme harikaydı, ekibe çok uygun.","en":"Phone screen was excellent, strong team fit."}'::jsonb))),
    (uid, j1, 'Daniel Okafor', 'd.okafor@outlook.com', 'Senior Frontend Engineer', 'screening', 88, 'linkedin', now() - interval '12 days', 'Remote · GMT+1', '6 yrs',
     '{"tr":"Performans optimizasyonu odaklı, büyük ölçekli e-ticaret frontend''leri kurmuş bir mühendis.","en":"Performance-focused engineer who has built large-scale e-commerce frontends."}',
     '[{"label":{"tr":"React / TS","en":"React / TS"},"value":90},{"label":{"tr":"Performans","en":"Performance"},"value":92},{"label":{"tr":"Sistem tasarımı","en":"System design"},"value":80},{"label":{"tr":"İletişim","en":"Communication"},"value":84}]', '[]'),
    (uid, j2, 'Priya Nair', 'priya.nair@gmail.com', 'Product Designer', 'offer', 91, 'careers', now() - interval '17 days', 'London, UK', '7 yrs',
     '{"tr":"Uçtan uca ürün tasarımcısı; B2B SaaS akışlarını ve bir tasarım sistemini tek başına yürütmüş.","en":"End-to-end product designer who owned B2B SaaS flows and a design system solo."}',
     '[{"label":{"tr":"UX akışları","en":"UX flows"},"value":94},{"label":{"tr":"Görsel tasarım","en":"Visual design"},"value":89},{"label":{"tr":"Araştırma","en":"Research"},"value":86},{"label":{"tr":"Prototipleme","en":"Prototyping"},"value":92}]',
     jsonb_build_array(jsonb_build_object('who','Sam Lee','at',now() - interval '10 days','text','{"tr":"Portfolyo olağanüstü. Teklif hazırlanıyor.","en":"Portfolio is outstanding. Drafting the offer."}'::jsonb))),
    (uid, j3, 'Jonas Weber', 'jonas.weber@proton.me', 'Backend Engineer', 'applied', 82, 'inbound', now() - interval '9 days', 'Berlin, DE', '5 yrs',
     '{"tr":"Go ve PostgreSQL ile yüksek-trafikli API''ler kurmuş; olay-güdümlü mimaride deneyimli.","en":"Built high-traffic APIs in Go and PostgreSQL; experienced with event-driven architecture."}',
     '[{"label":{"tr":"Go / Node","en":"Go / Node"},"value":88},{"label":{"tr":"Veritabanları","en":"Databases"},"value":85},{"label":{"tr":"Mimari","en":"Architecture"},"value":78},{"label":{"tr":"İletişim","en":"Communication"},"value":76}]', '[]'),
    (uid, j2, 'Aisha Khan', 'aisha.k@gmail.com', 'Product Designer', 'screening', 79, 'agency', now() - interval '11 days', 'Toronto, CA', '4 yrs',
     '{"tr":"Mobil-öncelikli tasarımda güçlü; ajans geçmişiyle çok sayıda marka projesi teslim etmiş.","en":"Strong in mobile-first design; agency background with many brand projects shipped."}',
     '[{"label":{"tr":"UX akışları","en":"UX flows"},"value":82},{"label":{"tr":"Görsel tasarım","en":"Visual design"},"value":88},{"label":{"tr":"Araştırma","en":"Research"},"value":70},{"label":{"tr":"Prototipleme","en":"Prototyping"},"value":80}]', '[]'),
    (uid, j1, 'Tom Becker', 'tom.becker@gmail.com', 'Senior Frontend Engineer', 'applied', 71, 'linkedin', now() - interval '9 days', 'Remote · EST', '4 yrs',
     '{"tr":"Vue ve React deneyimi; startup ortamında hızlı iterasyon geçmişi var, sistem tasarımı gelişmeye açık.","en":"Vue and React experience; fast-iteration startup background, system design still developing."}',
     '[{"label":{"tr":"React / TS","en":"React / TS"},"value":74},{"label":{"tr":"Performans","en":"Performance"},"value":68},{"label":{"tr":"Sistem tasarımı","en":"System design"},"value":62},{"label":{"tr":"İletişim","en":"Communication"},"value":80}]', '[]'),
    (uid, j3, 'Lena Fischer', 'lena.fischer@gmail.com', 'Backend Engineer', 'interview', 86, 'referral', now() - interval '14 days', 'Amsterdam, NL', '6 yrs',
     '{"tr":"Dağıtık sistemler ve Kubernetes''te derin; ödeme altyapısı ölçeklendirme tecrübesi var.","en":"Deep in distributed systems and Kubernetes; scaled payment infrastructure."}',
     '[{"label":{"tr":"Go / Node","en":"Go / Node"},"value":90},{"label":{"tr":"Veritabanları","en":"Databases"},"value":88},{"label":{"tr":"Mimari","en":"Architecture"},"value":84},{"label":{"tr":"İletişim","en":"Communication"},"value":82}]', '[]'),
    (uid, j1, 'Carlos Mendes', 'carlos.mendes@gmail.com', 'Senior Frontend Engineer', 'hired', 93, 'referral', now() - interval '25 days', 'Lisbon, PT', '9 yrs',
     '{"tr":"Tasarım sistemleri ve erişilebilirlikte uzman; üç ekipte mühendislik kültürü kurmuş.","en":"Expert in design systems and accessibility; built engineering culture across three teams."}',
     '[{"label":{"tr":"React / TS","en":"React / TS"},"value":95},{"label":{"tr":"Sistem tasarımı","en":"System design"},"value":91},{"label":{"tr":"Liderlik","en":"Leadership"},"value":90},{"label":{"tr":"İletişim","en":"Communication"},"value":92}]', '[]'),
    (uid, j4, 'Nina Petrova', 'nina.petrova@gmail.com', 'Growth Marketer', 'applied', 76, 'careers', now() - interval '10 days', 'Remote · CET', '5 yrs',
     '{"tr":"Ücretli edinim ve içerik büyümesinde güçlü; bir SaaS''ın MQL''lerini iki katına çıkarmış.","en":"Strong in paid acquisition and content growth; doubled a SaaS''s MQLs."}',
     '[{"label":{"tr":"Edinim","en":"Acquisition"},"value":84},{"label":{"tr":"Analitik","en":"Analytics"},"value":80},{"label":{"tr":"İçerik","en":"Content"},"value":78},{"label":{"tr":"İletişim","en":"Communication"},"value":74}]', '[]'),
    (uid, j3, 'Ravi Sharma', 'ravi.sharma@gmail.com', 'Backend Engineer', 'screening', 81, 'linkedin', now() - interval '11 days', 'Bangalore, IN', '7 yrs',
     '{"tr":"Node ve Python ile veri-yoğun servisler kurmuş; gözlemlenebilirlik ve test kültürüne önem verir.","en":"Built data-heavy services in Node and Python; values observability and a strong test culture."}',
     '[{"label":{"tr":"Go / Node","en":"Go / Node"},"value":83},{"label":{"tr":"Veritabanları","en":"Databases"},"value":86},{"label":{"tr":"Mimari","en":"Architecture"},"value":79},{"label":{"tr":"İletişim","en":"Communication"},"value":78}]', '[]'),
    (uid, j2, 'Grace Liu', 'grace.liu@gmail.com', 'Product Designer', 'interview', 84, 'inbound', now() - interval '15 days', 'Singapore, SG', '5 yrs',
     '{"tr":"Veri-bilgili tasarımcı; A/B testleriyle dönüşümü %30 artırmış akışlar tasarlamış.","en":"Data-informed designer; shipped flows that lifted conversion 30% via A/B testing."}',
     '[{"label":{"tr":"UX akışları","en":"UX flows"},"value":87},{"label":{"tr":"Görsel tasarım","en":"Visual design"},"value":83},{"label":{"tr":"Araştırma","en":"Research"},"value":88},{"label":{"tr":"Prototipleme","en":"Prototyping"},"value":81}]', '[]'),
    (uid, j4, 'Omar Haddad', 'omar.haddad@gmail.com', 'Growth Marketer', 'offer', 87, 'referral', now() - interval '18 days', 'Dubai, AE', '6 yrs',
     '{"tr":"Full-funnel growth; iki B2B markasında geliri yıllık %40 büyütmüş, deney kültürü kurmuş.","en":"Full-funnel growth; grew revenue 40% YoY at two B2B brands and built an experimentation culture."}',
     '[{"label":{"tr":"Edinim","en":"Acquisition"},"value":89},{"label":{"tr":"Analitik","en":"Analytics"},"value":88},{"label":{"tr":"İçerik","en":"Content"},"value":82},{"label":{"tr":"İletişim","en":"Communication"},"value":90}]', '[]');

  return true;
end $$;

revoke all on function public.seed_demo_workspace() from public, anon;
grant execute on function public.seed_demo_workspace() to authenticated;
