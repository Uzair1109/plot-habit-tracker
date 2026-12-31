-- Plot upgrade migration — run once in the Supabase SQL Editor (or `supabase db push`).
-- Adds the legacy tables referenced by earlier Plot builds, plus the new workspace document.
-- Safe to re-run: tables, columns, indexes and policies are all created idempotently.

create extension if not exists pgcrypto;

-- 1. Rest passes -------------------------------------------------------------
create table if not exists public.rest_passes (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  pass_date date not null,
  created_at timestamptz not null default now()
);
alter table public.rest_passes add column if not exists created_at timestamptz not null default now();
create index if not exists rest_passes_user_id_idx on public.rest_passes(user_id);
create index if not exists rest_passes_habit_date_idx on public.rest_passes(habit_id, pass_date);

-- 2. Daily check-ins ---------------------------------------------------------
create table if not exists public.daily_checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  water_glasses int default 0 check (water_glasses >= 0 and water_glasses <= 24),
  mood text,
  reflection_note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, checkin_date)
);
alter table public.daily_checkins add column if not exists water_glasses int default 0;
alter table public.daily_checkins add column if not exists mood text;
alter table public.daily_checkins add column if not exists reflection_note text;
alter table public.daily_checkins add column if not exists updated_at timestamptz not null default now();
-- Needed for `upsert(..., { onConflict: "user_id,checkin_date" })` on older installs.
create unique index if not exists daily_checkins_user_date_unique on public.daily_checkins(user_id, checkin_date);

-- 3. Planner events ----------------------------------------------------------
create table if not exists public.planner_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_date date not null,
  title text not null check (char_length(title) between 1 and 120),
  notes text not null default '',
  category text not null default 'event' check (category in ('todo', 'event', 'birthday', 'deadline')),
  is_highlighted boolean not null default false,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.planner_events add column if not exists notes text not null default '';
alter table public.planner_events add column if not exists category text not null default 'event';
alter table public.planner_events add column if not exists is_highlighted boolean not null default false;
alter table public.planner_events add column if not exists is_completed boolean not null default false;
alter table public.planner_events add column if not exists created_at timestamptz not null default now();
create index if not exists planner_events_user_date_idx on public.planner_events(user_id, event_date);

-- 4. Workspace document ------------------------------------------------------
create table if not exists public.plot_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.rest_passes enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.planner_events enable row level security;
alter table public.plot_workspaces enable row level security;

-- Rest passes: owner only, and the habit must belong to the same user.
drop policy if exists "Users can select own rest passes" on public.rest_passes;
create policy "Users can select own rest passes" on public.rest_passes for select to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can insert own rest passes" on public.rest_passes;
create policy "Users can insert own rest passes" on public.rest_passes for insert to authenticated with check (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can update own rest passes" on public.rest_passes;
create policy "Users can update own rest passes" on public.rest_passes for update to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid())) with check (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can delete own rest passes" on public.rest_passes;
create policy "Users can delete own rest passes" on public.rest_passes for delete to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));

-- Daily check-ins: owner only.
drop policy if exists "Users can select own daily checkins" on public.daily_checkins;
create policy "Users can select own daily checkins" on public.daily_checkins for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own daily checkins" on public.daily_checkins;
create policy "Users can insert own daily checkins" on public.daily_checkins for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own daily checkins" on public.daily_checkins;
create policy "Users can update own daily checkins" on public.daily_checkins for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own daily checkins" on public.daily_checkins;
create policy "Users can delete own daily checkins" on public.daily_checkins for delete to authenticated using (auth.uid() = user_id);

-- Planner events: owner only.
drop policy if exists "Users can select own planner events" on public.planner_events;
create policy "Users can select own planner events" on public.planner_events for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own planner events" on public.planner_events;
create policy "Users can insert own planner events" on public.planner_events for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own planner events" on public.planner_events;
create policy "Users can update own planner events" on public.planner_events for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own planner events" on public.planner_events;
create policy "Users can delete own planner events" on public.planner_events for delete to authenticated using (auth.uid() = user_id);

-- Workspace document: one row per user, owner only.
drop policy if exists "Users can select own plot workspace" on public.plot_workspaces;
create policy "Users can select own plot workspace" on public.plot_workspaces for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own plot workspace" on public.plot_workspaces;
create policy "Users can insert own plot workspace" on public.plot_workspaces for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own plot workspace" on public.plot_workspaces;
create policy "Users can update own plot workspace" on public.plot_workspaces for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own plot workspace" on public.plot_workspaces;
create policy "Users can delete own plot workspace" on public.plot_workspaces for delete to authenticated using (auth.uid() = user_id);
