-- أثر | Athar — قاعدة البيانات v2 (آمنة لإعادة التشغيل)
-- التشغيل: Supabase → SQL Editor → New query → الصق الملف كاملًا → Run.
-- لا يحذف أي بيانات موجودة. يمكن تشغيله أكثر من مرة.

create extension if not exists "pgcrypto";

-- ───────── الملفات الشخصية ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  is_disabled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists onboarded boolean not null default false;
alter table public.profiles add column if not exists focus text[] not null default '{}';
alter table public.profiles add column if not exists prefs jsonb not null default '{}'::jsonb;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- حسابات سجّلت قبل تشغيل هذا الملف تحصل على ملف شخصي أيضًا
insert into public.profiles (id, display_name)
select u.id, split_part(u.email,'@',1) from auth.users u on conflict (id) do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not is_disabled);
$$;

-- لا يستطيع المستخدم تغيير دوره أو تعطيل حسابه (auth.uid() فارغ في محرر SQL فيُسمح هناك)
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.is_disabled is distinct from old.is_disabled)
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'غير مصرح بتعديل الصلاحيات';
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_fields();

-- ───────── البيانات الشخصية ─────────
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  start_date date not null default current_date,
  target_days int check (target_days > 0),
  frequency text not null default 'daily',
  progress int not null default 0 check (progress between 0 and 100),
  status text not null default 'active' check (status in ('active','paused','done')),
  created_at timestamptz not null default now()
);
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  title text not null,
  days_of_week int[] not null default '{0,1,2,3,4,5,6}',
  times_per_day int not null default 1 check (times_per_day between 1 and 50),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null default current_date,
  count int not null default 1 check (count > 0),
  note text,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);
alter table public.habits add column if not exists category text not null default 'faith';
alter table public.habits add column if not exists unit text not null default '';
alter table public.habits add column if not exists step int not null default 1 check (step between 1 and 10000);
alter table public.habits add column if not exists anchor text check (anchor in ('fajr','dhuhr','asr','maghrib','isha'));
-- العادات الرقمية (مثل 2000 مل ماء) تحتاج هدفًا أكبر من 50
alter table public.habits drop constraint if exists habits_times_per_day_check;
alter table public.habits add constraint habits_times_per_day_check check (times_per_day between 1 and 100000);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'habits_category_check') then
    alter table public.habits add constraint habits_category_check check (category in ('faith','life'));
  end if;
end $$;

-- الصلوات الخمس: صف واحد لكل صلاة أُدّيت في يوم
create table if not exists public.prayer_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  prayer text not null check (prayer in ('fajr','dhuhr','asr','maghrib','isha')),
  log_date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, prayer, log_date)
);
-- kind: فرض أو سنة (السنن اختيارية ولا تدخل في حساب التقدّم)
alter table public.prayer_logs add column if not exists kind text not null default 'fard' check (kind in ('fard','sunnah'));
alter table public.prayer_logs drop constraint if exists prayer_logs_user_id_prayer_log_date_key;
create unique index if not exists prayer_logs_unique_kind on public.prayer_logs (user_id, prayer, log_date, kind);
create index if not exists prayer_logs_user_date on public.prayer_logs (user_id, log_date);

create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_date date not null default current_date,
  items jsonb not null default '[]',
  unique (user_id, plan_date)
);
create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'achievement' check (kind in ('achievement','reflection','lesson','moment','change')),
  body text not null,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete cascade,
  remind_time time not null,
  enabled boolean not null default true
);

-- ───────── المحتوى العام (تديره الإدارة، للمراحل القادمة) ─────────
create table if not exists public.categories (id uuid primary key default gen_random_uuid(), name text not null unique, created_at timestamptz not null default now());
create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  kind text not null default 'article' check (kind in ('article','lesson','video','benefit','reading_plan','playlist')),
  title text not null, description text, body text,
  source text not null,
  url text,
  status text not null default 'draft' check (status in ('draft','in_review','published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  title text not null, intro text, goals text[] not null default '{}',
  starts_on date, ends_on date,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now()
);
alter table public.seasons add column if not exists source text not null default '';
create table if not exists public.season_plans (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  title text not null, description text, duration_days int,
  suggested_habits jsonb not null default '[]',
  content_ids uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published'))
);
alter table public.season_plans add column if not exists source text not null default '';
create table if not exists public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_id uuid not null references public.content(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

create index if not exists goals_user on public.goals (user_id);
create index if not exists habits_user on public.habits (user_id);
create index if not exists habit_logs_user_date on public.habit_logs (user_id, log_date);
create index if not exists reflections_user_date on public.reflections (user_id, entry_date);

-- ───────── Row Level Security ─────────
do $$ declare t text; begin
  foreach t in array array['profiles','goals','habits','habit_logs','prayer_logs','daily_plans','reflections','reminders','categories','content','seasons','season_plans','user_favorites'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update using (public.is_admin());

-- بيانات العبادات الشخصية: للمالك فقط. الإدارة لا تصل إليها.
do $$ declare t text; begin
  foreach t in array array['goals','habits','habit_logs','prayer_logs','daily_plans','reflections','reminders','user_favorites'] loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format('create policy %I on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_owner_all', t);
  end loop;
end $$;

-- المحتوى العام: المنشور يقرؤه المسجّلون، والإدارة تدير الكل
do $$ declare t text; begin
  foreach t in array array['categories','content','seasons','season_plans'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin', t);
    execute format('create policy %I on public.%I for all using (public.is_admin()) with check (public.is_admin())', t || '_admin', t);
  end loop;
end $$;
create policy categories_read on public.categories for select using (auth.uid() is not null);
create policy content_read on public.content for select using (status = 'published');
create policy seasons_read on public.seasons for select using (status = 'published');
create policy season_plans_read on public.season_plans for select using (status = 'published');

-- إحصائيات مجمّعة فقط للإدارة، بلا أي بيانات شخصية
create or replace function public.admin_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'غير مصرح'; end if;
  return json_build_object(
    'users', (select count(*) from profiles),
    'active_users_30d', (select count(distinct user_id) from habit_logs where log_date > current_date - 30),
    'published_content', (select count(*) from content where status = 'published'),
    'published_seasons', (select count(*) from seasons where status = 'published'));
end $$;

-- أول مدير: بعد التسجيل من التطبيق نفّذ مرة واحدة (غيّر البريد):
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
