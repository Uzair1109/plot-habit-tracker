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
