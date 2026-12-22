-- ============================================================
-- EngMaster AI - Supabase PostgreSQL Schema + Row Level Security
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Bảng lưu các bộ bài tập (tự nhập hoặc tạo bằng Gemini AI)
create table if not exists public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text default '',
  topic text not null default 'Tổng hợp',
  level text not null default 'B1',
  source text not null default 'manual' check (source in ('manual', 'ai')),
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng lưu lịch sử làm bài và điểm số
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  exercise_set_id uuid references public.exercise_sets(id) on delete set null,
  exercise_set_title text not null,
  score integer not null default 0,
  total integer not null default 0,
  answers jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);

-- 3. Bảng lưu tiến độ học kiến thức (các thì/chủ điểm đã đánh dấu thuộc)
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mastered_topics text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Bật Row Level Security (RLS)
alter table public.exercise_sets enable row level security;
alter table public.practice_attempts enable row level security;
alter table public.user_progress enable row level security;

-- Policies cho exercise_sets
drop policy if exists "Users can view own exercise_sets" on public.exercise_sets;
create policy "Users can view own exercise_sets"
  on public.exercise_sets for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own exercise_sets" on public.exercise_sets;
create policy "Users can insert own exercise_sets"
  on public.exercise_sets for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own exercise_sets" on public.exercise_sets;
create policy "Users can update own exercise_sets"
  on public.exercise_sets for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own exercise_sets" on public.exercise_sets;
create policy "Users can delete own exercise_sets"
  on public.exercise_sets for delete
  using (auth.uid() = user_id);

-- Policies cho practice_attempts
drop policy if exists "Users can view own practice_attempts" on public.practice_attempts;
create policy "Users can view own practice_attempts"
  on public.practice_attempts for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own practice_attempts" on public.practice_attempts;
create policy "Users can insert own practice_attempts"
  on public.practice_attempts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own practice_attempts" on public.practice_attempts;
create policy "Users can delete own practice_attempts"
  on public.practice_attempts for delete
  using (auth.uid() = user_id);

-- Policies cho user_progress
drop policy if exists "Users can view own user_progress" on public.user_progress;
create policy "Users can view own user_progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can upsert own user_progress" on public.user_progress;
create policy "Users can upsert own user_progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own user_progress" on public.user_progress;
create policy "Users can update own user_progress"
  on public.user_progress for update
  using (auth.uid() = user_id);

-- Index để truy vấn nhanh theo user
create index if not exists idx_exercise_sets_user on public.exercise_sets(user_id, created_at desc);
create index if not exists idx_practice_attempts_user on public.practice_attempts(user_id, completed_at desc);

-- ============================================================
-- 4. Daily Listening & Speaking (Lộ trình 7 tháng / 210 ngày)
-- ============================================================

create table if not exists public.daily_ls_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_day integer not null default 1 check (current_day between 1 and 210),
  streak_days integer not null default 0,
  last_practice_date date,
  total_time_seconds integer not null default 0,
  records jsonb not null default '{}'::jsonb,
  adaptation jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_ls_review_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  day integer not null check (day between 1 and 210),
  category text not null check (category in (
    'listening_sentence',
    'vocab_expression',
    'pronunciation',
    'speaking_expression',
    'grammar_mistake'
  )),
  en text not null,
  vi text not null,
  note text,
  correct_form text,
  interval_step integer not null default 0 check (interval_step between 0 and 3),
  next_review_at timestamptz not null default now(),
  review_count integer not null default 0,
  lapse_count integer not null default 0,
  created_at timestamptz not null default now(),
  last_reviewed_at timestamptz
);

alter table public.daily_ls_progress enable row level security;
alter table public.daily_ls_review_items enable row level security;

drop policy if exists "Users can manage own daily_ls_progress" on public.daily_ls_progress;
create policy "Users can manage own daily_ls_progress"
  on public.daily_ls_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own daily_ls_review_items" on public.daily_ls_review_items;
create policy "Users can manage own daily_ls_review_items"
  on public.daily_ls_review_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_daily_ls_review_due on public.daily_ls_review_items(user_id, next_review_at);
