-- Plot database schema. Run in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  plant_type text not null default 'bonsai' check (plant_type in ('bonsai', 'cactus', 'monstera', 'fern')),
  current_streak int not null default 0 check (current_streak >= 0),
  longest_streak int not null default 0 check (longest_streak >= 0),
  growth_stage int not null default 0 check (growth_stage between 0 and 3),
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id bigserial primary key,
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  completed_date date not null,
  created_at timestamptz not null default now(),
  constraint habit_logs_habit_date_unique unique (habit_id, completed_date)
);

create index if not exists habits_user_id_idx on public.habits(user_id);
create index if not exists habit_logs_habit_date_idx on public.habit_logs(habit_id, completed_date);
create index if not exists habit_logs_user_id_idx on public.habit_logs(user_id);

alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

-- Habits: every operation is restricted to the authenticated owner.
drop policy if exists "Users can select own habits" on public.habits;
create policy "Users can select own habits" on public.habits for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own habits" on public.habits;
create policy "Users can insert own habits" on public.habits for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own habits" on public.habits;
create policy "Users can update own habits" on public.habits for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own habits" on public.habits;
create policy "Users can delete own habits" on public.habits for delete to authenticated using (auth.uid() = user_id);

-- Logs: ownership is checked on every operation. The habit must also belong to the user.
drop policy if exists "Users can select own habit logs" on public.habit_logs;
create policy "Users can select own habit logs" on public.habit_logs for select to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can insert own habit logs" on public.habit_logs;
create policy "Users can insert own habit logs" on public.habit_logs for insert to authenticated with check (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can update own habit logs" on public.habit_logs;
create policy "Users can update own habit logs" on public.habit_logs for update to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid())) with check (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));
drop policy if exists "Users can delete own habit logs" on public.habit_logs;
create policy "Users can delete own habit logs" on public.habit_logs for delete to authenticated using (auth.uid() = user_id and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid()));

-- Rest passes: earned rest days applied to a habit's yesterday.
create table if not exists public.rest_passes (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  pass_date date not null,
  created_at timestamptz not null default now()
);
create index if not exists rest_passes_user_id_idx on public.rest_passes(user_id);
create index if not exists rest_passes_habit_date_idx on public.rest_passes(habit_id, pass_date);

-- Daily check-ins: one row per user per local calendar day.
create table if not exists public.daily_checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  water_glasses int default 0 check (water_glasses >= 0 and water_glasses <= 24),
  mood text,
  reflection_note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, checkin_date)
);
create index if not exists daily_checkins_user_date_idx on public.daily_checkins(user_id, checkin_date);

-- Planner events: calendar entries, to-dos, birthdays and deadlines.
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
create index if not exists planner_events_user_date_idx on public.planner_events(user_id, event_date);

-- Workspace document: tasks, blocks, goals, money, routines, vision, timer and daily trackers.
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
