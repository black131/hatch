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