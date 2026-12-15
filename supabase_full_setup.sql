-- MyGrade — full idempotent setup (run in Supabase SQL Editor; safe to re-run)
-- Sole admin: soulaimaneamra@gmail.com
-- Schema-compatibility audited 2026-12-14 against supabase/migrations/* (real
-- tables: profiles/subjects/grades/study_sessions only) and docs/pro-schema.sql
-- (app_settings/calendar_events/pro_requests/activation_codes/feedback).
-- Rule applied throughout: CREATE TABLE IF NOT EXISTS is a no-op on a table that
-- already exists, so EVERY column referenced later (index/constraint/trigger/
-- policy/functi-- policy/function/grant/UPDATE) is first guaranteed by ADD COLUMN IF NOT EXISTS.
-- policy/function/grant/UPDATE) is first guaranteed by ADD COLUMN IF NOT EXISTS.
on/grant/UPDATE) is first guaranteed by ADD COLUMN IF NOT EXISTS.
-- No table or row is dropped or deleted; nullable guards + NULL-only backfills
-- keep pre-existing rows valid.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

-- ===== 1. profiles =====
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 40),
  level_id text check (level_id is null or char_length(level_id) between 1 and 20),
  stream_id text check (stream_id is null or char_length(stream_id) between 1 and 60),
  stream text,
  is_admin boolean not null default false,
  is_pro boolean not null default false,
  pro_expires_at timestamptz,
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Real migration table only has id/full_name/level_id/created_at/updated_at.
-- Guard EVERY referenced column: CREATE TABLE IF NOT EXISTS above is a no-op
-- on the pre-existing table, so anything not added here stays missing and any
-- later reference (grant, trigger, function, update) fails with 42703.
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists level_id text;
alter table public.profiles add column if not exists stream_id text;
alter table public.profiles add column if not exists stream text;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists is_pro boolean not null default false;
alter table public.profiles add column if not exists pro_expires_at timestamptz;
alter table public.profiles add column if not exists xp integer not null default 0;
alter table public.profiles add column if not exists level integer not null default 1;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
-- Backfill only where NULL/empty; never overwrites existing data.
update public.profiles set full_name = '' where full_name is null;
update public.profiles set stream_id = stream where stream_id is null and stream is not null;
update public.profiles set stream = stream_id where stream is null and stream_id is not null;

-- JWT-based admin check: no profiles lookup, so no RLS recursion.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) = 'soulaimaneamra@gmail.com' $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, level_id, stream_id, stream, is_admin)
  values (new.id, new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 40),
    left(nullif(new.raw_user_meta_data ->> 'level_id', ''), 20),
    left(nullif(coalesce(new.raw_user_meta_data ->> 'stream_id', new.raw_user_meta_data ->> 'stream'), ''), 60),
    left(nullif(coalesce(new.raw_user_meta_data ->> 'stream_id', new.raw_user_meta_data ->> 'stream'), ''), 60),
    lower(coalesce(new.email, '')) = 'soulaimaneamra@gmail.com')
  on conflict (id) do nothing;
  return new;
end; $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

update public.profiles set is_admin = true where lower(email) = 'soulaimaneamra@gmail.com';
-- keep admin flag if later signup trigger missed an existing auth user:
insert into public.profiles (id, email, is_admin)
select id, email, true from auth.users where lower(coalesce(email,'')) = 'soulaimaneamra@gmail.com'
on conflict (id) do update set is_admin = true, email = excluded.email;

grant select on public.profiles to authenticated;
grant update (full_name, level_id, stream_id, stream) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
drop policy if exists "Students read their own profile" on public.profiles;
create policy "Students read their own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id or public.is_admin());
drop policy if exists "Students update their own profile" on public.profiles;
create policy "Students update their own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id or public.is_admin()) with check ((select auth.uid()) = id or public.is_admin());


-- ===== 2. student data (already-used tables) =====
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  coefficient numeric(4,2) not null default 1 check (coefficient > 0),
  position integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject_id uuid not null, label text not null default '' check (char_length(label) <= 60),
  score numeric(4,2) not null check (score >= 0 and score <= 20),
  test_date date, position integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade
);
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject_id uuid,
  subject_label text not null default '' check (char_length(subject_label) <= 40),
  subject_name text,
  title text not null check (char_length(title) between 1 and 80),
  day_of_week smallint not null default 1 check (day_of_week between 1 and 7),
  session_date date,
  is_done boolean not null default false, completed boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete set null (subject_id)
);
-- Migration tables already have every column below except the three study_sessions
-- additions written by mygrade-student.ts (subject_name/session_date/completed).
-- Add-column guards are still listed for all of them so a partial/older table
-- can never break the indexes, FK, trigger or policies that follow.
alter table public.subjects add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.subjects add column if not exists name text not null default '';
alter table public.subjects add column if not exists coefficient numeric(4,2) not null default 1;
alter table public.subjects add column if not exists position integer not null default 0;
alter table public.subjects add column if not exists created_at timestamptz not null default now();
alter table public.subjects add column if not exists updated_at timestamptz not null default now();
alter table public.grades add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.grades add column if not exists subject_id uuid;
alter table public.grades add column if not exists label text not null default '';
alter table public.grades add column if not exists score numeric(4,2);
alter table public.grades add column if not exists test_date date;
alter table public.grades add column if not exists position integer not null default 0;
alter table public.grades add column if not exists created_at timestamptz not null default now();
alter table public.grades add column if not exists updated_at timestamptz not null default now();
-- NOTE (app drift, not fixed by SQL): mygrade-student.ts writes grades.mark/title,
-- which do not exist in the migration schema (score/label). No columns invented
-- for them here; the app code must be aligned separately.
alter table public.study_sessions add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.study_sessions add column if not exists subject_id uuid;
alter table public.study_sessions add column if not exists subject_label text not null default '';
alter table public.study_sessions add column if not exists subject_name text;
alter table public.study_sessions add column if not exists title text;
alter table public.study_sessions add column if not exists day_of_week smallint not null default 1;
alter table public.study_sessions add column if not exists session_date date;
alter table public.study_sessions add column if not exists is_done boolean not null default false;
alter table public.study_sessions add column if not exists completed boolean not null default false;
alter table public.study_sessions add column if not exists created_at timestamptz not null default now();
alter table public.study_sessions add column if not exists updated_at timestamptz not null default now();
-- Composite FK target grades/study_sessions -> subjects(id,user_id) needs the
-- unique constraint even if a pre-existing subjects table somehow lacks it.
-- Guarded: skipped if an equivalent unique index/constraint already exists.
do $$ begin
  -- True if subjects already has ANY unique constraint/index on exactly (id,user_id):
  if exists (
    select 1 from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'subjects' and i.indisunique and i.indnatts = 2
      and (select array_agg(a.attname order by k.ord) from unnest(i.indkey) with ordinality as k(attnum, ord)
             join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum)
          = array['id','user_id']::name[]
  ) then
    null;  -- already satisfied (the migration's UNIQUE(id,user_id) lands here)
  else
    begin
      alter table public.subjects add constraint subjects_id_user_id_key unique (id, user_id);
    exception when duplicate_object then null;
      when unique_violation then null;  -- pre-existing duplicate rows: do not fail the whole run
    end;
  end if;
end $$;
create index if not exists subjects_user_id_position_idx on public.subjects(user_id, position);
create index if not exists grades_subject_id_user_id_idx on public.grades(subject_id, user_id);
create index if not exists grades_user_id_idx on public.grades(user_id);
create index if not exists study_sessions_user_id_day_idx on public.study_sessions(user_id, day_of_week);
create index if not exists study_sessions_subject_id_idx on public.study_sessions(subject_id, user_id);
grant select, insert, update, delete on public.subjects, public.grades, public.study_sessions to authenticated;
grant all on public.subjects, public.grades, public.study_sessions to service_role, postgres;
alter table public.subjects enable row level security;
alter table public.grades enable row level security;
alter table public.study_sessions enable row level security;
do $$
declare t text;
begin
  foreach t in array array['subjects','grades','study_sessions'] loop
    execute format('drop policy if exists "Students read their own %s" on public.%I;', t, t);
    execute format('create policy "Students read their own %s" on public.%I for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());', t, t);
    execute format('drop policy if exists "Students add their own %s" on public.%I;', t, t);
    execute format('create policy "Students add their own %s" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id or public.is_admin());', t, t);
    execute format('drop policy if exists "Students update their own %s" on public.%I;', t, t);
    execute format('create policy "Students update their own %s" on public.%I for update to authenticated using ((select auth.uid()) = user_id or public.is_admin()) with check ((select auth.uid()) = user_id or public.is_admin());', t, t);
    execute format('drop policy if exists "Students delete their own %s" on public.%I;', t, t);
    execute format('create policy "Students delete their own %s" on public.%I for delete to authenticated using ((select auth.uid()) = user_id or public.is_admin());', t, t);
    execute format('drop trigger if exists %I on public.%I;', t || '_set_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at();', t || '_set_updated_at', t);
  end loop;
end; $$;

-- ===== 3. app_settings + calendar_events =====
create table if not exists public.app_settings (
  id bigint generated always as identity primary key,
  plan_exam_week_price numeric(8,2) not null default 10, plan_exam_week_days int not null default 7,
  plan_monthly_price numeric(8,2) not null default 20, plan_monthly_days int not null default 30,
  plan_term_price numeric(8,2) not null default 50, plan_term_days int not null default 90,
  plan_academic_year_price numeric(8,2) not null default 100, plan_academic_year_days int not null default 270,
  holiday_discount_percent int not null default 20 check (holiday_discount_percent between 20 and 30),
  payment_phone text not null default '', cash_plus_ref text not null default '', bank_rib text not null default '',
  ad_title text not null default '', ad_body text not null default '', ad_href text not null default '',
  daily_image_quota int not null default 10,
  plans jsonb not null default '[]'::jsonb, pricing jsonb not null default '[]'::jsonb,
  key text, name text, setting_key text, "value" jsonb, setting_value jsonb,
  is_pro boolean not null default false,
  updated_at timestamptz not null default now()
);
-- docs/pro-schema.sql version has ONLY: id, plan_*_price/days (8), holiday_discount_percent,
-- payment_phone/cash_plus_ref/bank_rib, ad_*, daily_image_quota, updated_at.
-- buildSettingsUpdate() also writes plans/pricing/pro_prices/payment_info/ads_config/
-- holiday_discount_enabled. Existing table = no-op CREATE, so guard them all:
alter table public.app_settings add column if not exists plan_exam_week_price numeric(8,2) not null default 10;
alter table public.app_settings add column if not exists plan_exam_week_days int not null default 7;
alter table public.app_settings add column if not exists plan_monthly_price numeric(8,2) not null default 20;
alter table public.app_settings add column if not exists plan_monthly_days int not null default 30;
alter table public.app_settings add column if not exists plan_term_price numeric(8,2) not null default 50;
alter table public.app_settings add column if not exists plan_term_days int not null default 90;
alter table public.app_settings add column if not exists plan_academic_year_price numeric(8,2) not null default 100;
alter table public.app_settings add column if not exists plan_academic_year_days int not null default 270;
alter table public.app_settings add column if not exists holiday_discount_percent int not null default 20;
alter table public.app_settings add column if not exists payment_phone text not null default '';
alter table public.app_settings add column if not exists cash_plus_ref text not null default '';
alter table public.app_settings add column if not exists bank_rib text not null default '';
alter table public.app_settings add column if not exists ad_title text not null default '';
alter table public.app_settings add column if not exists ad_body text not null default '';
alter table public.app_settings add column if not exists ad_href text not null default '';
alter table public.app_settings add column if not exists daily_image_quota int not null default 10;
alter table public.app_settings add column if not exists plans jsonb not null default '[]'::jsonb;
alter table public.app_settings add column if not exists pricing jsonb not null default '[]'::jsonb;
alter table public.app_settings add column if not exists "value" jsonb default '{}'::jsonb;
alter table public.app_settings add column if not exists is_pro boolean not null default false;
alter table public.app_settings add column if not exists pro_prices jsonb not null default '{}'::jsonb;
alter table public.app_settings add column if not exists payment_info jsonb not null default '{}'::jsonb;
alter table public.app_settings add column if not exists ads_config jsonb not null default '{}'::jsonb;
alter table public.app_settings add column if not exists holiday_discount_enabled boolean not null default true;
alter table public.app_settings add column if not exists updated_at timestamptz not null default now();
grant select on public.app_settings to anon, authenticated;
grant all on public.app_settings to service_role, postgres;
alter table public.app_settings enable row level security;
drop policy if exists "Anyone can read app settings" on public.app_settings;
create policy "Anyone can read app settings" on public.app_settings for select to anon, authenticated using (true);
drop policy if exists "Admin manages app settings" on public.app_settings;
create policy "Admin manages app settings" on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
do $$ begin if not exists (select 1 from public.app_settings) then insert into public.app_settings default values; end if; end $$ language plpgsql;

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  name text, title text, event_name text,
  event_date date not null default current_date, start_date date, starts_on date, "date" date, "start" date,
  end_date date, ends_on date, "end" date,
  discount_percent int check (discount_percent between 20 and 30),
  is_holiday boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint calendar_events_dates_check check (end_date is null or end_date >= event_date)
);
-- docs/pro-schema.sql version has only name/event_date/end_date/discount_percent/
-- is_holiday/created_at. buildCalendarPayload() writes every alias below + kind +
-- updated_at. Guard all of them before the trigger/index/policies reference them:
alter table public.calendar_events add column if not exists name text;
alter table public.calendar_events add column if not exists title text;
alter table public.calendar_events add column if not exists event_name text;
alter table public.calendar_events add column if not exists event_date date;
alter table public.calendar_events add column if not exists start_date date;
alter table public.calendar_events add column if not exists starts_on date;
alter table public.calendar_events add column if not exists "date" date;
alter table public.calendar_events add column if not exists "start" date;
alter table public.calendar_events add column if not exists end_date date;
alter table public.calendar_events add column if not exists ends_on date;
alter table public.calendar_events add column if not exists "end" date;
alter table public.calendar_events add column if not exists kind text;
alter table public.calendar_events add column if not exists discount_percent int;
alter table public.calendar_events add column if not exists is_holiday boolean not null default true;
alter table public.calendar_events add column if not exists created_at timestamptz not null default now();
alter table public.calendar_events add column if not exists updated_at timestamptz not null default now();
-- Backfill aliases from whichever canonical column a pre-existing row has,
-- then relax the original NOT NULLs so alias-only legacy rows stay valid.
update public.calendar_events set title = coalesce(title, name, event_name) where title is null;
update public.calendar_events set event_name = coalesce(event_name, title, name) where event_name is null;
update public.calendar_events set name = coalesce(name, title, event_name) where name is null;
update public.calendar_events set start_date = coalesce(start_date, event_date, starts_on, "date", "start");
update public.calendar_events set starts_on = coalesce(starts_on, start_date, event_date, "date", "start");
update public.calendar_events set "date" = coalesce("date", start_date, event_date, starts_on, "start");
update public.calendar_events set "start" = coalesce("start", start_date, event_date, starts_on, "date");
update public.calendar_events set event_date = coalesce(event_date, start_date, starts_on, "date", "start") where event_date is null;
update public.calendar_events set ends_on = coalesce(ends_on, end_date, "end");
update public.calendar_events set "end" = coalesce("end", ends_on, end_date);
update public.calendar_events set end_date = coalesce(end_date, ends_on, "end") where end_date is null;
update public.calendar_events set end_date = event_date where end_date is null and event_date is not null;
alter table public.calendar_events alter column event_date drop not null;
alter table public.calendar_events alter column event_date set default current_date;
alter table public.calendar_events alter column name drop not null;
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='calendar_events' and column_name='event_date')
     and exists (select 1 from information_schema.columns where table_schema='public' and table_name='calendar_events' and column_name='end_date') then
    execute 'create index if not exists calendar_events_date_idx on public.calendar_events(event_date, end_date)';
  end if;
end $$;
grant select on public.calendar_events to anon, authenticated;
grant all on public.calendar_events to service_role, postgres;
alter table public.calendar_events enable row level security;
drop policy if exists "Anyone can read calendar events" on public.calendar_events;
create policy "Anyone can read calendar events" on public.calendar_events for select to anon, authenticated using (true);
drop policy if exists "Admin manages calendar events" on public.calendar_events;
create policy "Admin manages calendar events" on public.calendar_events for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop trigger if exists calendar_events_set_updated_at on public.calendar_events;
create trigger calendar_events_set_updated_at before update on public.calendar_events for each row execute function public.set_updated_at();


-- ===== 4. lessons / exams / questions (curriculum.ts reads position + aliases) =====
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null default '', name text, subject text not null default 'مادة', subject_name text,
  matiere text, materia text, detail text, description text, note text,
  level_id text, level text, niveau text,
  stream_id text, stream text,
  position integer not null default 0, is_published boolean not null default true,
  content jsonb not null default '{}'::jsonb, file_url text, pdf_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null default '', name text, subject text not null default 'مادة', subject_name text,
  matiere text, materia text, detail text, description text, note text,
  level_id text, level text, niveau text,
  stream_id text, stream text,
  exam_type text, type text, year int,
  answer_key text, topics jsonb not null default '[]'::jsonb,
  position integer not null default 0, is_published boolean not null default true,
  file_url text, pdf_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete cascade,
  exam_id uuid references public.exams(id) on delete cascade,
  subject text, subject_name text,
  level_id text, level text, niveau text,
  stream_id text, stream text,
  question text not null default '', expression text,
  options jsonb not null default '[]'::jsonb, correct_index int check (correct_index is null or correct_index >= 0),
  explanation text, is_published boolean not null default true,
  position integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
do $$
declare t text;
begin
  foreach t in array array['lessons','exams','questions'] loop
    execute format('alter table public.%I add column if not exists position integer not null default 0;', t);
    execute format('alter table public.%I add column if not exists is_published boolean not null default true;', t);
    execute format('alter table public.%I add column if not exists created_at timestamptz not null default now();', t);
    execute format('alter table public.%I add column if not exists updated_at timestamptz not null default now();', t);
    -- Every column buildLessonExamPayload/buildQuestionPayload writes, plus the
    -- aliases curriculum readers probe. Without these, admin inserts fail on a
    -- pre-existing table that lacks them (CREATE TABLE IF NOT EXISTS is a no-op).
    execute format('alter table public.%I add column if not exists subject text;', t);
    execute format('alter table public.%I add column if not exists subject_name text;', t);
    execute format('alter table public.%I add column if not exists level text;', t);
    execute format('alter table public.%I add column if not exists niveau text;', t);
    execute format('alter table public.%I add column if not exists stream text;', t);
    execute format('alter table public.%I add column if not exists created_by uuid references auth.users(id) on delete set null;', t);
    -- level_id/stream_id are the verified intended columns (curriculum.ts reads
    -- them; admin-dashboard payloads write them). Ensure them before the index
    -- below instead of assuming a pre-existing table already has them — the
    -- create table if not exists above is a no-op in that case.
    execute format('alter table public.%I add column if not exists level_id text;', t);
    execute format('alter table public.%I add column if not exists stream_id text;', t);
    execute format('grant select on public.%I to anon, authenticated;', t);
    execute format('grant all on public.%I to service_role, postgres;', t);
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "Anyone can read %s" on public.%I;', t, t);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'is_published') then
      execute format('create policy "Anyone can read %s" on public.%I for select to anon, authenticated using (is_published is true or public.is_admin());', t, t);
    else
      execute format('create policy "Anyone can read %s" on public.%I for select to anon, authenticated using (public.is_admin());', t, t);
    end if;
    execute format('drop policy if exists "Admin manages %s" on public.%I;', t, t);
    execute format('create policy "Admin manages %s" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin());', t, t);
    execute format('drop trigger if exists %I on public.%I;', t || '_set_updated_at', t);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'updated_at') then
      execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at();', t || '_set_updated_at', t);
    end if;
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'level_id')
       and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'stream_id') then
      execute format('create index if not exists %I on public.%I (level_id, stream_id, position);', t || '_lvl_stream_pos_idx', t);
    end if;
  end loop;
end $$;
alter table public.questions add column if not exists lesson_id uuid references public.lessons(id) on delete cascade;
alter table public.questions add column if not exists exam_id uuid references public.exams(id) on delete cascade;
-- Per-table columns the payloads write only on their own table (the loop above
-- only guarantees the shared subset). No-op on freshly created tables:
alter table public.lessons add column if not exists title text;
alter table public.lessons add column if not exists name text;
alter table public.lessons add column if not exists matiere text;
alter table public.lessons add column if not exists materia text;
alter table public.lessons add column if not exists detail text;
alter table public.lessons add column if not exists description text;
alter table public.lessons add column if not exists note text;
alter table public.lessons add column if not exists content jsonb not null default '{}'::jsonb;
alter table public.lessons add column if not exists file_url text;
alter table public.lessons add column if not exists pdf_url text;
alter table public.exams add column if not exists title text;
alter table public.exams add column if not exists name text;
alter table public.exams add column if not exists matiere text;
alter table public.exams add column if not exists materia text;
alter table public.exams add column if not exists detail text;
alter table public.exams add column if not exists description text;
alter table public.exams add column if not exists note text;
alter table public.exams add column if not exists exam_type text;
alter table public.exams add column if not exists type text;
alter table public.exams add column if not exists year int;
alter table public.exams add column if not exists answer_key text;
alter table public.exams add column if not exists topics jsonb not null default '[]'::jsonb;
alter table public.exams add column if not exists file_url text;
alter table public.exams add column if not exists pdf_url text;
alter table public.questions add column if not exists question text;
alter table public.questions add column if not exists expression text;
alter table public.questions add column if not exists options jsonb not null default '[]'::jsonb;
alter table public.questions add column if not exists correct_index int;
alter table public.questions add column if not exists explanation text;


-- ===== 5. pro_requests / activation_codes / feedback =====
create table if not exists public.pro_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  plan_id text not null check (plan_id in ('exam-week','monthly','term','academic-year')),
  operator text not null check (operator in ('inwi','orange','maroc-telecom','cash-plus','bank-rib','other')),
  proof_kind text not null check (proof_kind in ('code','screenshot')),
  recharge_code text, receipt_name text, receipt_path text, proof_fingerprint text not null,
  status text not null default 'pending_review' check (status in ('pending_review','approved','rejected')),
  provisional_granted boolean not null default false, provisional_until timestamptz,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid,
  constraint pro_requests_code_format check (proof_kind = 'screenshot' or recharge_code ~ '^[0-9]{14}$')
);
-- ROOT CAUSE of ERROR 42703 column "proof_fingerprint" does not exist:
-- docs/pro-schema.sql created pro_requests WITHOUT receipt_path/reviewed_by,
-- and a previous partial run of this script made this table exist without
-- proof_fingerprint. CREATE TABLE IF NOT EXISTS above is then a no-op and the
-- unique index below failed. Guard EVERY referenced column BEFORE the indexes.
-- proof_fingerprint is nullable here (pre-existing rows have no value to copy);
-- the app always writes it on insert (pro.ts fingerprintProof) and the unique
-- index still rejects duplicate non-null values. No rows are deleted/changed.
alter table public.pro_requests add column if not exists user_id uuid references public.profiles(id) on delete set null;
alter table public.pro_requests add column if not exists plan_id text;
alter table public.pro_requests add column if not exists operator text;
alter table public.pro_requests add column if not exists proof_kind text;
alter table public.pro_requests add column if not exists recharge_code text;
alter table public.pro_requests add column if not exists receipt_name text;
alter table public.pro_requests add column if not exists receipt_path text;
alter table public.pro_requests add column if not exists proof_fingerprint text;
alter table public.pro_requests add column if not exists status text not null default 'pending_review';
alter table public.pro_requests add column if not exists provisional_granted boolean not null default false;
alter table public.pro_requests add column if not exists provisional_until timestamptz;
alter table public.pro_requests add column if not exists note text;
alter table public.pro_requests add column if not exists created_at timestamptz not null default now();
alter table public.pro_requests add column if not exists reviewed_at timestamptz;
alter table public.pro_requests add column if not exists reviewed_by uuid;
-- Backfill fingerprints from data already present, using the EXACT formula
-- pro-plans.ts fingerprintProof() uses: sha256('code:'||digits) for code
-- proofs, sha256('receipt:'||lower(receipt_name)) for screenshot proofs.
-- (pgcrypto is enabled at the top of this script.) Rows with neither source
-- value keep NULL; NULLs never collide in the unique index.
update public.pro_requests
   set proof_fingerprint = encode(digest(convert_to('code:' || recharge_code, 'UTF8'), 'sha256'), 'hex')
 where proof_fingerprint is null and recharge_code is not null;
update public.pro_requests
   set proof_fingerprint = encode(digest(convert_to('receipt:' || lower(receipt_name), 'UTF8'), 'sha256'), 'hex')
 where proof_fingerprint is null and receipt_name is not null;
create unique index if not exists pro_requests_fingerprint_uidx on public.pro_requests(proof_fingerprint);
-- One pending request per student. Unique-ified only when existing data allows
-- it; if duplicate pending rows already exist they are KEPT (never deleted) and
-- a plain index takes its place so the run cannot fail at this step.
do $$ begin
  if not exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'pro_requests'
                   and indexname in ('pro_requests_one_pending_idx','pro_requests_one_pending_uidx')) then
    begin
      create unique index pro_requests_one_pending_uidx on public.pro_requests(user_id)
        where status = 'pending_review' and user_id is not null;
    exception when unique_violation then
      create index pro_requests_one_pending_idx on public.pro_requests(user_id)
        where status = 'pending_review' and user_id is not null;
    end;
  end if;
end $$;
grant select, insert on public.pro_requests to authenticated;
grant all on public.pro_requests to service_role, postgres;
alter table public.pro_requests enable row level security;
drop policy if exists "Students read their own pro requests" on public.pro_requests;
create policy "Students read their own pro requests" on public.pro_requests for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Students submit their own pro requests" on public.pro_requests;
create policy "Students submit their own pro requests" on public.pro_requests for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Admin manages pro requests" on public.pro_requests;
create policy "Admin manages pro requests" on public.pro_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());


create table if not exists public.activation_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) between 6 and 32),
  plan_id text check (plan_id in ('exam-week','monthly','term','academic-year')),
  days int not null check (days > 0),
  status text not null default 'unused' check (status in ('unused','used','expired')),
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz, expires_at timestamptz, duration_days int,
  created_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null
);
-- docs/pro-schema.sql version lacks duration_days/created_by; the RPC below
-- reads v.days, v.duration_days, v.status, v.used_by, v.expires_at, v.plan_id
-- and updates status/used_at/used_by. Guard every one before the function:
alter table public.activation_codes add column if not exists code text;
alter table public.activation_codes add column if not exists plan_id text;
alter table public.activation_codes add column if not exists days int;
alter table public.activation_codes add column if not exists status text not null default 'unused';
alter table public.activation_codes add column if not exists used_by uuid references public.profiles(id) on delete set null;
alter table public.activation_codes add column if not exists used_at timestamptz;
alter table public.activation_codes add column if not exists expires_at timestamptz;
alter table public.activation_codes add column if not exists duration_days int;
alter table public.activation_codes add column if not exists created_at timestamptz not null default now();
alter table public.activation_codes add column if not exists created_by uuid references auth.users(id) on delete set null;
-- Keep code uniqueness even if a pre-existing table somehow lacks it:
do $$ begin
  if not exists (
    select 1 from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'activation_codes' and i.indisunique and i.indnatts = 1
      and (select a.attname from unnest(i.indkey) as k(attnum)
             join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum) = 'code'
  ) then
    begin
      create unique index activation_codes_code_uidx on public.activation_codes(code);
    exception when unique_violation then null;  -- duplicate code rows already present: keep them, do not fail
    end;
  end if;
end $$;
grant select, update on public.activation_codes to authenticated;
grant all on public.activation_codes to service_role, postgres;
alter table public.activation_codes enable row level security;
drop policy if exists "Students redeem codes via RPC" on public.activation_codes;
create policy "Students redeem codes via RPC" on public.activation_codes for update to authenticated using (status = 'unused') with check (status = 'used');
drop policy if exists "Admin manages activation codes" on public.activation_codes;
create policy "Admin manages activation codes" on public.activation_codes for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.redeem_activation_code(p_code text, p_user_id uuid default null)
returns table (status text, days int, plan_id text)
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select * into v from public.activation_codes where code = upper(p_code) for update;
  if not found then return query select 'invalid'::text, null::int, null::text; return; end if;
  if v.status = 'used' or v.used_by is not null then return query select 'used'::text, null::int, null::text; return; end if;
  if v.expires_at is not null and v.expires_at < now() then return query select 'expired'::text, null::int, null::text; return; end if;
  update public.activation_codes set status = 'used', used_at = now(), used_by = coalesce(p_user_id, auth.uid()) where id = v.id;
  update public.profiles set is_pro = true,
    pro_expires_at = greatest(coalesce(pro_expires_at, now()), now()) + make_interval(days => coalesce(v.days, v.duration_days, 30))
    where id = coalesce(p_user_id, auth.uid());
  return query select 'redeemed'::text, coalesce(v.days, v.duration_days), v.plan_id;
end; $$;
revoke all on function public.redeem_activation_code(text, uuid) from public;
grant execute on function public.redeem_activation_code(text, uuid) to authenticated, anon;


create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  kind text not null default 'feedback' check (kind in ('feedback','bug','idea')),
  message text not null check (char_length(message) between 1 and 2000),
  rating int check (rating between 1 and 5), page text, user_agent text,
  created_at timestamptz not null default now()
);
-- docs/pro-schema.sql version lacks status/resolved_at/resolved_by (read by
-- parseFeedbackRow). Guard every referenced column before grants/policies:
alter table public.feedback add column if not exists user_id uuid references public.profiles(id) on delete set null;
alter table public.feedback add column if not exists kind text not null default 'feedback';
alter table public.feedback add column if not exists message text;
alter table public.feedback add column if not exists rating int;
alter table public.feedback add column if not exists page text;
alter table public.feedback add column if not exists user_agent text;
alter table public.feedback add column if not exists created_at timestamptz not null default now();
alter table public.feedback add column if not exists status text not null default 'open' check (status in ('open','resolved'));
alter table public.feedback add column if not exists resolved_at timestamptz;
alter table public.feedback add column if not exists resolved_by uuid;
grant insert on public.feedback to anon, authenticated;
grant select on public.feedback to authenticated;
grant all on public.feedback to service_role, postgres;
alter table public.feedback enable row level security;
drop policy if exists "Anyone can send feedback" on public.feedback;
create policy "Anyone can send feedback" on public.feedback for insert to anon, authenticated with check (true);
drop policy if exists "Students read their own feedback" on public.feedback;
create policy "Students read their own feedback" on public.feedback for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Admin manages feedback" on public.feedback;
create policy "Admin manages feedback" on public.feedback for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== 6. storage buckets: receipts (pro proof uploads) + exams (admin uploads) =====
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('exams', 'exams', true) on conflict (id) do nothing;
alter table storage.objects enable row level security;
drop policy if exists "Admin reads receipts" on storage.objects;
create policy "Admin reads receipts" on storage.objects for select to authenticated using (bucket_id = 'receipts' and public.is_admin());
drop policy if exists "Students upload own receipts" on storage.objects;
create policy "Students upload own receipts" on storage.objects for insert to authenticated with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Admin manages receipts" on storage.objects;
create policy "Admin manages receipts" on storage.objects for all to authenticated using (bucket_id = 'receipts' and public.is_admin()) with check (bucket_id = 'receipts' and public.is_admin());
drop policy if exists "Anyone reads exams" on storage.objects;
create policy "Anyone reads exams" on storage.objects for select to anon, authenticated using (bucket_id = 'exams');
drop policy if exists "Admin manages exams storage" on storage.objects;
create policy "Admin manages exams storage" on storage.objects for all to authenticated using (bucket_id = 'exams' and public.is_admin()) with check (bucket_id = 'exams' and public.is_admin());
drop policy if exists "Admin uploads exams" on storage.objects;
create policy "Admin uploads exams" on storage.objects for insert to authenticated with check (bucket_id = 'exams' and public.is_admin());
-- end
