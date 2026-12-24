-- İk-Mete: YENİ veritabanı tek seferlik kurulum (schema + 002 … 006). Supabase > SQL Editor'e yapıştırıp Run'a basın. Tekrar çalıştırmak güvenlidir.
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

  insert into jobs (owner_id, title, dept, location, status, opened_at, requirements, description) values
    (uid, 'Satış Uzmanı', '{"tr":"Satış","en":"Sales"}', '{"tr":"Ankara · Ofis ve saha","en":"Ankara · Office and field"}', 'interviewing', now() - interval '30 days', 'Üniversite mezunu; En az 2 yıl B2B satış veya saha satış deneyimi; Müşteri ilişkileri ve ikna becerisi güçlü; MS Office, özellikle Excel kullanımı; Teklif hazırlama ve satış raporlama deneyimi; B sınıfı ehliyet', 'Sanayi ve ticaret müşterilerine yönelik satış faaliyetlerini yürütecek bir satış uzmanı arıyoruz. Yeni müşteri kazanımı, mevcut müşterilerle ilişki, teklif hazırlama ve satış sonrası takip görevin kapsamındadır.')
    returning id into j1;
  insert into jobs (owner_id, title, dept, location, status, opened_at, requirements, description) values
    (uid, 'Muhasebe Uzmanı', '{"tr":"Finans","en":"Finance"}', '{"tr":"Ankara · Ofis","en":"Ankara · Office"}', 'interviewing', now() - interval '34 days', 'Üniversite mezunu (iktisat, işletme, maliye veya muhasebe); En az 3 yıl genel muhasebe deneyimi; Vergi ve SGK mevzuatı bilgisi; E-fatura, e-defter ve e-arşiv süreçlerine hâkimiyet; Muhasebe programı ve ileri Excel kullanımı', 'Genel muhasebe işlemlerini yürütecek ve mali müşavirle koordinasyon içinde çalışacak bir muhasebe uzmanı arıyoruz. Fatura ve gider kayıtları, banka ve kasa mutabakatı, dönem sonu işlemleri ve beyanname hazırlığı görevin kapsamındadır.')
    returning id into j2;
  insert into jobs (owner_id, title, dept, location, status, opened_at, requirements, description) values
    (uid, 'Depo Sorumlusu', '{"tr":"Operasyon","en":"Operations"}', '{"tr":"Ankara · OSB","en":"Ankara · OSB"}', 'open', now() - interval '21 days', 'En az lise mezunu; Depo ve stok yönetiminde en az 2 yıl deneyim; Geçerli forklift operatör belgesi; Mal kabul, sevkiyat ve stok sayımı deneyimi; Barkodlu stok veya ERP kullanımı; Vardiyalı çalışmaya uygun', 'Mal kabul, stok ve sevkiyat süreçlerini yönetecek bir depo sorumlusu arıyoruz. Stok sayımı, depo düzeni, ekip koordinasyonu ve iş sağlığı ve güvenliği kurallarına uyum görevin kapsamındadır.')
    returning id into j3;
  insert into jobs (owner_id, title, dept, location, status, opened_at, requirements, description) values
    (uid, 'Pazarlama Uzmanı', '{"tr":"Pazarlama","en":"Marketing"}', '{"tr":"Ankara / Hibrit","en":"Ankara / Hybrid"}', 'open', now() - interval '19 days', 'Üniversite mezunu; En az 2 yıl dijital pazarlama veya sosyal medya yönetimi deneyimi; Reklam bütçesi yönetimi ve kampanya raporlama; İçerik üretimi; Analitik araçlara hâkimiyet', 'Dijital kanallarda şirketin tanıtımını yürütecek bir pazarlama uzmanı arıyoruz. Sosyal medya, içerik üretimi, reklam yönetimi ve kampanya raporlaması görevin kapsamındadır.')
    returning id into j4;
  insert into jobs (owner_id, title, dept, location, status, opened_at) values
    (uid, 'Müşteri Temsilcisi', '{"tr":"Müşteri","en":"Customer"}', '{"tr":"Ankara","en":"Ankara"}', 'paused', now() - interval '52 days');

  -- Örnek adayların e-postaları example.com: gerçek kişilere yanlışlıkla e-posta gitmesin.
  insert into candidates (owner_id, job_id, name, email, role, stage, score, source, applied_at, location, experience, summary, skills, notes) values
    (uid, j1, 'Elif Yıldız', 'elif.yildiz@example.com', 'Satış Uzmanı', 'interview', 94, 'referral', now() - interval '13 days', 'Ankara', '8 yıl',
     '{"tr": "8 yıllık B2B satış deneyimi olan aday, sanayi müşterilerine yönelik bayi ağını yönetmiş; Excel ve CRM ile haftalık raporluyor.", "en": "Candidate with 8 years of B2B sales who managed a dealer network serving industrial customers and reports weekly with Excel and a CRM."}',
     '[{"label": {"tr": "Satış deneyimi", "en": "Sales experience"}, "value": 96}, {"label": {"tr": "Müşteri ilişkileri", "en": "Customer relations"}, "value": 90}, {"label": {"tr": "Raporlama", "en": "Reporting"}, "value": 88}, {"label": {"tr": "İletişim", "en": "Communication"}, "value": 95}]', jsonb_build_array(jsonb_build_object('who','İK ekibi','at',now() - interval '5 days','text','{"tr": "Telefon eleme harikaydı, ekibe çok uygun.", "en": "Phone screen was excellent, strong team fit."}'::jsonb))),
    (uid, j1, 'Mehmet Kaya', 'mehmet.kaya@example.com', 'Satış Uzmanı', 'screening', 88, 'linkedin', now() - interval '12 days', 'İstanbul', '6 yıl',
     '{"tr": "Perakende ve toptan satışta büyük hesap yönetmiş, hedef odaklı çalışan satış uzmanı.", "en": "Sales specialist who managed key accounts in retail and wholesale and works target-driven."}',
     '[{"label": {"tr": "Satış deneyimi", "en": "Sales experience"}, "value": 90}, {"label": {"tr": "Müşteri ilişkileri", "en": "Customer relations"}, "value": 92}, {"label": {"tr": "Raporlama", "en": "Reporting"}, "value": 80}, {"label": {"tr": "İletişim", "en": "Communication"}, "value": 84}]', '[]'),
    (uid, j2, 'Selin Arslan', 'selin.arslan@example.com', 'Muhasebe Uzmanı', 'offer', 91, 'careers', now() - interval '17 days', 'İzmir', '7 yıl',
     '{"tr": "Genel muhasebe, KDV ve mizan hazırlama deneyimi olan, e-defter ve e-fatura süreçlerine hâkim muhasebeci.", "en": "Accountant experienced in general ledger, VAT and trial balance, comfortable with e-ledger and e-invoice."}',
     '[{"label": {"tr": "Muhasebe bilgisi", "en": "Accounting knowledge"}, "value": 94}, {"label": {"tr": "Mevzuat", "en": "Regulations"}, "value": 89}, {"label": {"tr": "Excel", "en": "Excel"}, "value": 86}, {"label": {"tr": "Dikkat ve düzen", "en": "Accuracy"}, "value": 92}]', jsonb_build_array(jsonb_build_object('who','İK ekibi','at',now() - interval '5 days','text','{"tr": "Portfolyo olağanüstü. Teklif hazırlanıyor.", "en": "Portfolio is outstanding. Drafting the offer."}'::jsonb))),
    (uid, j3, 'Ahmet Demir', 'ahmet.demir@example.com', 'Depo Sorumlusu', 'applied', 82, 'inbound', now() - interval '9 days', 'Bursa', '5 yıl',
     '{"tr": "Organize sanayi bölgesinde 5 yıl depo ve sevkiyat yönetmiş; forklift belgeli ve stok sayımında titiz.", "en": "Ran warehouse and dispatch for 5 years in an industrial zone; forklift certified and thorough with stock counts."}',
     '[{"label": {"tr": "Depo yönetimi", "en": "Warehouse management"}, "value": 88}, {"label": {"tr": "Stok takibi", "en": "Stock control"}, "value": 85}, {"label": {"tr": "Ekip yönetimi", "en": "Team management"}, "value": 78}, {"label": {"tr": "İş sağlığı ve güvenliği", "en": "Health and safety"}, "value": 76}]', '[]'),
    (uid, j2, 'Zeynep Şahin', 'zeynep.sahin@example.com', 'Muhasebe Uzmanı', 'screening', 79, 'agency', now() - interval '11 days', 'Ankara', '4 yıl',
     '{"tr": "Ön muhasebe ve cari hesap takibinde deneyimli; Excel makroları ve raporlamada güçlü.", "en": "Experienced in bookkeeping and accounts follow-up; strong with Excel macros and reporting."}',
     '[{"label": {"tr": "Muhasebe bilgisi", "en": "Accounting knowledge"}, "value": 82}, {"label": {"tr": "Mevzuat", "en": "Regulations"}, "value": 88}, {"label": {"tr": "Excel", "en": "Excel"}, "value": 70}, {"label": {"tr": "Dikkat ve düzen", "en": "Accuracy"}, "value": 80}]', '[]'),
    (uid, j1, 'Burak Öztürk', 'burak.ozturk@example.com', 'Satış Uzmanı', 'applied', 71, 'linkedin', now() - interval '9 days', 'Eskişehir', '4 yıl',
     '{"tr": "Saha satışında 4 yıl çalışmış, yeni bayi kazanımında başarılı, Ankara ve çevresini iyi tanıyor.", "en": "4 years in field sales, successful at winning new dealers, knows Ankara and the surrounding region well."}',
     '[{"label": {"tr": "Satış deneyimi", "en": "Sales experience"}, "value": 74}, {"label": {"tr": "Müşteri ilişkileri", "en": "Customer relations"}, "value": 68}, {"label": {"tr": "Raporlama", "en": "Reporting"}, "value": 62}, {"label": {"tr": "İletişim", "en": "Communication"}, "value": 80}]', '[]'),
    (uid, j3, 'Merve Aydın', 'merve.aydin@example.com', 'Depo Sorumlusu', 'interview', 86, 'referral', now() - interval '14 days', 'Kocaeli', '6 yıl',
     '{"tr": "Lojistik ve depo operasyonlarında barkodlu stok sistemleriyle çalışmış, ekip koordinasyonunda güçlü.", "en": "Worked with barcode stock systems in logistics and warehouse operations; strong at coordinating teams."}',
     '[{"label": {"tr": "Depo yönetimi", "en": "Warehouse management"}, "value": 90}, {"label": {"tr": "Stok takibi", "en": "Stock control"}, "value": 88}, {"label": {"tr": "Ekip yönetimi", "en": "Team management"}, "value": 84}, {"label": {"tr": "İş sağlığı ve güvenliği", "en": "Health and safety"}, "value": 82}]', '[]'),
    (uid, j1, 'Can Yılmaz', 'can.yilmaz@example.com', 'Satış Uzmanı', 'hired', 93, 'referral', now() - interval '25 days', 'Konya', '9 yıl',
     '{"tr": "9 yıllık satış ve bölge müdürlüğü deneyimi; ekip kurmuş ve ciro hedeflerini üst üste aşmış.", "en": "9 years in sales and regional management; built teams and beat revenue targets repeatedly."}',
     '[{"label": {"tr": "Satış deneyimi", "en": "Sales experience"}, "value": 95}, {"label": {"tr": "Müşteri ilişkileri", "en": "Customer relations"}, "value": 91}, {"label": {"tr": "Raporlama", "en": "Reporting"}, "value": 90}, {"label": {"tr": "İletişim", "en": "Communication"}, "value": 92}]', '[]'),
    (uid, j4, 'Deniz Koç', 'deniz.koc@example.com', 'Pazarlama Uzmanı', 'applied', 76, 'careers', now() - interval '10 days', 'Antalya', '5 yıl',
     '{"tr": "Sosyal medya ve içerik yönetiminde 5 yıl; reklam bütçesi yönetmiş, kampanya sonuçlarını raporluyor.", "en": "5 years in social media and content; managed ad budgets and reports on campaign results."}',
     '[{"label": {"tr": "Dijital pazarlama", "en": "Digital marketing"}, "value": 84}, {"label": {"tr": "İçerik üretimi", "en": "Content"}, "value": 80}, {"label": {"tr": "Analiz", "en": "Analytics"}, "value": 78}, {"label": {"tr": "Yaratıcılık", "en": "Creativity"}, "value": 74}]', '[]'),
    (uid, j3, 'Ayşe Çelik', 'ayse.celik@example.com', 'Depo Sorumlusu', 'screening', 81, 'linkedin', now() - interval '11 days', 'Gaziantep', '7 yıl',
     '{"tr": "Depo ve sevkiyat planlamada 7 yıl; ERP kullanımı ve iş sağlığı ve güvenliği eğitimleri tamam.", "en": "7 years in warehouse and dispatch planning; ERP user with completed health and safety training."}',
     '[{"label": {"tr": "Depo yönetimi", "en": "Warehouse management"}, "value": 83}, {"label": {"tr": "Stok takibi", "en": "Stock control"}, "value": 86}, {"label": {"tr": "Ekip yönetimi", "en": "Team management"}, "value": 79}, {"label": {"tr": "İş sağlığı ve güvenliği", "en": "Health and safety"}, "value": 78}]', '[]'),
    (uid, j2, 'Hülya Polat', 'hulya.polat@example.com', 'Muhasebe Uzmanı', 'interview', 84, 'inbound', now() - interval '15 days', 'Ankara', '5 yıl',
     '{"tr": "Mali müşavirlik bürosunda 5 yıl; beyanname, SGK bildirgeleri ve defter tutma işlerinde deneyimli.", "en": "5 years at a tax advisory office; experienced in filings, social-security returns and bookkeeping."}',
     '[{"label": {"tr": "Muhasebe bilgisi", "en": "Accounting knowledge"}, "value": 87}, {"label": {"tr": "Mevzuat", "en": "Regulations"}, "value": 83}, {"label": {"tr": "Excel", "en": "Excel"}, "value": 88}, {"label": {"tr": "Dikkat ve düzen", "en": "Accuracy"}, "value": 81}]', '[]'),
    (uid, j4, 'Emre Güneş', 'emre.gunes@example.com', 'Pazarlama Uzmanı', 'offer', 87, 'referral', now() - interval '18 days', 'İstanbul', '6 yıl',
     '{"tr": "E-ticaret pazarlamasında 6 yıl; arama motoru ve sosyal medya reklamlarında dönüşüm artırmış.", "en": "6 years in e-commerce marketing; raised conversions in search and social ads."}',
     '[{"label": {"tr": "Dijital pazarlama", "en": "Digital marketing"}, "value": 89}, {"label": {"tr": "İçerik üretimi", "en": "Content"}, "value": 88}, {"label": {"tr": "Analiz", "en": "Analytics"}, "value": 82}, {"label": {"tr": "Yaratıcılık", "en": "Creativity"}, "value": 90}]', '[]');

  return true;
end $$;

revoke all on function public.seed_demo_workspace() from public, anon;
grant execute on function public.seed_demo_workspace() to authenticated;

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

-- ─────────────────────────────────────────────────────────────────────────────
--  003 — Public careers page + applications. Safe to re-run.
--
--  The public pages and the /api/apply route read/write with the service role
--  on the server (with explicit owner filters), so RLS here stays owner-only.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.company_profiles (
  owner_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  slug        text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  name        text not null default '',
  about       text not null default '',
  website     text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.company_profiles enable row level security;

drop policy if exists "own company profile" on public.company_profiles;
create policy "own company profile" on public.company_profiles
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop trigger if exists company_profiles_touch on public.company_profiles;
create trigger company_profiles_touch before update on public.company_profiles
  for each row execute function public.touch_updated_at();

-- Public job ad text (the AI keeps using `requirements` for matching).
alter table public.jobs add column if not exists description text not null default '';

-- Applicant contact details + KVKK consent timestamp for careers-page applications.
alter table public.candidates add column if not exists phone text not null default '';
alter table public.candidates add column if not exists linkedin text not null default '';
alter table public.candidates add column if not exists consent_at timestamptz;

-- More sources: Kariyer.net and a catch-all.
alter table public.candidates drop constraint if exists candidates_source_check;
alter table public.candidates add constraint candidates_source_check
  check (source in ('careers', 'linkedin', 'kariyernet', 'referral', 'inbound', 'agency', 'other'));

-- Sample roles get a short public description too (existing rows + new accounts).
create or replace function public.sample_description(title text) returns text
language sql immutable as $$
  select case title
    when 'Senior Frontend Engineer' then 'Ürün ekibimizde, binlerce işe alımcının her gün kullandığı arayüzleri geliştirecek deneyimli bir frontend mühendisi arıyoruz. Tasarım sistemimize sahip çıkacak, performansı ve erişilebilirliği önemseyecek ve ekibe mentorluk yapacaksın.'
    when 'Product Designer' then 'Aday deneyiminden işe alımcı paneline kadar ürünün uçtan uca tasarımını üstlenecek bir ürün tasarımcısı arıyoruz. Araştırmayla başlayıp prototiple doğrulayan, B2B iş akışlarını sadeleştirmeyi seven biri olmalısın.'
    when 'Backend Engineer' then 'Ölçeklenen API''lerimizi, veri modelimizi ve olay tabanlı altyapımızı geliştirecek bir backend mühendisi arıyoruz. Güvenilirlik, test ve gözlemlenebilirlik senin için bir alışkanlık olmalı.'
    when 'Growth Marketer' then 'Ücretli kanallardan içeriğe kadar büyüme deneylerini tasarlayıp ölçecek bir growth marketer arıyoruz. Veriyle karar veren, B2B SaaS pazarlamasını bilen biri olmalısın.'
    when 'Customer Success Lead' then 'Müşterilerimizin başarısından sorumlu ekibi kuracak ve yönetecek bir lider arıyoruz. Yenileme ve genişleme hedeflerini sahiplenecek, müşterilerin sesini ürüne taşıyacaksın.'
    else ''
  end
$$;

update public.jobs set description = public.sample_description(title)
where description = '' and public.sample_description(title) <> '';

create or replace function public.fill_sample_requirements() returns trigger
language plpgsql as $$
begin
  if new.requirements = '' then
    new.requirements := public.sample_requirements(new.title);
  end if;
  if new.description = '' then
    new.description := public.sample_description(new.title);
  end if;
  return new;
end $$;

-- ── 004: ret e-postası kaydı ─────────────────────────────────────────────────
alter table candidates add column if not exists rejected_at timestamptz;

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
