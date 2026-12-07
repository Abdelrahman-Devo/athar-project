-- أثر | Athar — database schema + Row Level Security
-- Run once in Supabase: SQL Editor → New query → paste → Run.

create extension if not exists "pgcrypto";

-- ───────────── profiles ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  is_disabled boolean not null default false,
  theme text not null default 'light' check (theme in ('light','dark')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

-- Create a profile automatically for every new auth user. Role is ALWAYS 'user' here.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used by policies. SECURITY DEFINER avoids recursive RLS on profiles.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not is_disabled);
$$;

-- Block users from changing their own role / disabled flag (only admins may).
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.is_disabled is distinct from old.is_disabled)
     and auth.uid() is not null          -- null = SQL editor / service role, allowed
     and not public.is_admin() then
    raise exception 'غير مصرح بتعديل الصلاحيات';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ───────────── personal data ─────────────
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  start_date date not null default current_date,
  target_days int check (target_days > 0),
  frequency text not null default 'daily' check (frequency in ('daily','weekly','custom')),
  progress int not null default 0 check (progress between 0 and 100),
  status text not null default 'active' check (status in ('active','paused','done')),
  created_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  title text not null,
  days_of_week int[] not null default '{0,1,2,3,4,5,6}',   -- 0 = Sunday
  times_per_day int not null default 1 check (times_per_day between 1 and 50),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null default current_date,
  count int not null default 1 check (count > 0),
  note text,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create table public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_date date not null default current_date,
  items jsonb not null default '[]',
  unique (user_id, plan_date)
);

create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'achievement' check (kind in ('achievement','reflection','lesson','moment','change')),
  body text not null,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete cascade,
  remind_time time not null,
  enabled boolean not null default true
);

-- ───────────── public content (admin-managed) ─────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.content (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  kind text not null default 'article' check (kind in ('article','lesson','video','benefit','reading_plan','playlist')),
  title text not null,
  description text,
  body text,
  source text not null,                 -- المصدر إلزامي: لا محتوى ديني بدون مصدر
  url text,
  status text not null default 'draft' check (status in ('draft','in_review','published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  intro text,
  goals text[] not null default '{}',
  starts_on date,
  ends_on date,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now()
);

create table public.season_plans (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  title text not null,
  description text,
  duration_days int,
  suggested_habits jsonb not null default '[]',   -- [{ "title": "...", "times_per_day": 1 }]
  content_ids uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published'))
);

create table public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_id uuid not null references public.content(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

-- ───────────── indexes ─────────────
create index on public.goals (user_id);
create index on public.habits (user_id);
create index on public.habit_logs (user_id, log_date);
create index on public.reflections (user_id, entry_date);
create index on public.content (status, kind);

-- ───────────── Row Level Security ─────────────
alter table public.profiles       enable row level security;
alter table public.goals          enable row level security;
alter table public.habits         enable row level security;
alter table public.habit_logs     enable row level security;
alter table public.daily_plans    enable row level security;
alter table public.reflections    enable row level security;
alter table public.reminders      enable row level security;
alter table public.categories     enable row level security;
alter table public.content        enable row level security;
alter table public.seasons        enable row level security;
alter table public.season_plans   enable row level security;
alter table public.user_favorites enable row level security;

-- profiles: own row; admins read/update all (no access to personal data tables)
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_update_admin" on public.profiles for update using (public.is_admin());

-- personal tables: owner only. Admins deliberately get NO access to personal worship data.
do $$
declare t text;
begin
  foreach t in array array['goals','habits','habit_logs','daily_plans','reflections','reminders'] loop
    execute format('create policy "%1$s_owner_all" on public.%1$s for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

create policy "favorites_owner_all" on public.user_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- public content: signed-in users read published; admins manage everything
create policy "categories_read" on public.categories for select using (auth.uid() is not null);
create policy "categories_admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "content_read_published" on public.content for select using (status = 'published' or public.is_admin());
create policy "content_admin" on public.content for all using (public.is_admin()) with check (public.is_admin());

create policy "seasons_read_published" on public.seasons for select using (status = 'published' or public.is_admin());
create policy "seasons_admin" on public.seasons for all using (public.is_admin()) with check (public.is_admin());

create policy "season_plans_read_published" on public.season_plans for select using (status = 'published' or public.is_admin());
create policy "season_plans_admin" on public.season_plans for all using (public.is_admin()) with check (public.is_admin());

-- Aggregate-only stats for the admin dashboard (no personal records exposed).
create or replace function public.admin_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'غير مصرح'; end if;
  return json_build_object(
    'users', (select count(*) from profiles),
    'active_users_30d', (select count(distinct user_id) from habit_logs where log_date > current_date - 30),
    'published_content', (select count(*) from content where status = 'published'),
    'published_seasons', (select count(*) from seasons where status = 'published')
  );
end $$;

-- ───────────── making yourself the first admin ─────────────
-- After you register through the app, run this ONCE in the SQL editor (replace the email):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
-- (The protect trigger lets the SQL editor do this because auth.uid() is null there — see note in README.)
