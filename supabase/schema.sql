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
