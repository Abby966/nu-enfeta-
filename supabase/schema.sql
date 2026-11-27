-- ኑ እንፍታ schema. Paste into Supabase Dashboard > SQL Editor > Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ተጠቃሚ',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.qenes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  mezmur_title text not null,
  artist text,
  verse text not null,
  context text,
  is_solved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.solutions (
  id uuid primary key default gen_random_uuid(),
  qene_id uuid not null references public.qenes(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  sem text not null,
  werq text not null,
  context text,
  upvotes_count integer not null default 0,
  is_accepted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.solution_votes (
  solution_id uuid not null references public.solutions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (solution_id, user_id)   -- 1 vote per user per solution
);

create index if not exists qenes_created_idx on public.qenes (created_at desc);
create index if not exists solutions_qene_idx on public.solutions (qene_id);

-- Profile row on signup
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'ተጠቃሚ'),
    new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep solutions.upvotes_count in sync
create or replace function public.sync_upvotes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.solutions set upvotes_count = upvotes_count + 1 where id = new.solution_id;
  else
    update public.solutions set upvotes_count = greatest(upvotes_count - 1, 0) where id = old.solution_id;
  end if;
  return null;
end $$;
drop trigger if exists on_vote_change on public.solution_votes;
create trigger on_vote_change after insert or delete on public.solution_votes
  for each row execute function public.sync_upvotes();

-- Keep qenes.is_solved in sync with accepted solutions
create or replace function public.sync_solved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.qenes set is_solved = exists (
    select 1 from public.solutions where qene_id = new.qene_id and is_accepted)
  where id = new.qene_id;
  return null;
end $$;
drop trigger if exists on_accept_change on public.solutions;
create trigger on_accept_change after update of is_accepted on public.solutions
  for each row execute function public.sync_solved();

-- A qene author who is not the solution author may change ONLY is_accepted
create or replace function public.guard_solution_update() returns trigger
language plpgsql as $$
begin
  if pg_trigger_depth() = 1 and auth.uid() is distinct from old.author_id then
    if new.sem is distinct from old.sem or new.werq is distinct from old.werq
       or new.context is distinct from old.context or new.upvotes_count <> old.upvotes_count
       or new.author_id <> old.author_id or new.qene_id <> old.qene_id then
      raise exception 'Only the solution author can edit this solution';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_solution on public.solutions;
create trigger guard_solution before update on public.solutions
  for each row execute function public.guard_solution_update();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.qenes enable row level security;
alter table public.solutions enable row level security;
alter table public.solution_votes enable row level security;

create policy "profiles read" on public.profiles for select using (true);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);

create policy "qenes read" on public.qenes for select using (true);
create policy "qenes insert" on public.qenes for insert to authenticated with check (auth.uid() = author_id);
create policy "qenes update own" on public.qenes for update to authenticated using (auth.uid() = author_id);
create policy "qenes delete own" on public.qenes for delete to authenticated using (auth.uid() = author_id);

create policy "solutions read" on public.solutions for select using (true);
create policy "solutions insert" on public.solutions for insert to authenticated with check (auth.uid() = author_id);
create policy "solutions update own" on public.solutions for update to authenticated using (auth.uid() = author_id);
create policy "qene author can accept" on public.solutions for update to authenticated
  using (exists (select 1 from public.qenes q where q.id = qene_id and q.author_id = auth.uid()));
create policy "solutions delete own" on public.solutions for delete to authenticated using (auth.uid() = author_id);

create policy "votes read" on public.solution_votes for select using (true);
create policy "votes insert" on public.solution_votes for insert to authenticated with check (auth.uid() = user_id);
create policy "votes delete own" on public.solution_votes for delete to authenticated using (auth.uid() = user_id);
