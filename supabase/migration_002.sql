-- Run once in Supabase SQL Editor (after schema.sql). Adds likes, user ratings, leaderboard.

alter table public.profiles add column if not exists rating_avg numeric(3,2) not null default 0;
alter table public.profiles add column if not exists rating_count integer not null default 0;
alter table public.qenes add column if not exists likes_count integer not null default 0;

create table if not exists public.qene_likes (
  qene_id uuid not null references public.qenes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (qene_id, user_id)
);

create table if not exists public.user_ratings (
  rater_id uuid not null references public.profiles(id) on delete cascade,
  rated_id uuid not null references public.profiles(id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (rater_id, rated_id),
  check (rater_id <> rated_id)
);

create or replace function public.sync_likes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.qenes set likes_count = likes_count + 1 where id = new.qene_id;
  else
    update public.qenes set likes_count = greatest(likes_count - 1, 0) where id = old.qene_id;
  end if;
  return null;
end $$;
drop trigger if exists on_like_change on public.qene_likes;
create trigger on_like_change after insert or delete on public.qene_likes
  for each row execute function public.sync_likes();

create or replace function public.sync_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if tg_op = 'DELETE' then uid := old.rated_id; else uid := new.rated_id; end if;
  update public.profiles set
    rating_avg = coalesce((select round(avg(stars)::numeric, 2) from public.user_ratings where rated_id = uid), 0),
    rating_count = (select count(*) from public.user_ratings where rated_id = uid)
  where id = uid;
  return null;
end $$;
drop trigger if exists on_rating_change on public.user_ratings;
create trigger on_rating_change after insert or update or delete on public.user_ratings
  for each row execute function public.sync_rating();

alter table public.qene_likes enable row level security;
alter table public.user_ratings enable row level security;

drop policy if exists "likes read" on public.qene_likes;
drop policy if exists "likes insert" on public.qene_likes;
drop policy if exists "likes delete own" on public.qene_likes;
create policy "likes read" on public.qene_likes for select using (true);
create policy "likes insert" on public.qene_likes for insert to authenticated with check (auth.uid() = user_id);
create policy "likes delete own" on public.qene_likes for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "ratings read own" on public.user_ratings;
drop policy if exists "ratings insert" on public.user_ratings;
drop policy if exists "ratings update own" on public.user_ratings;
drop policy if exists "ratings delete own" on public.user_ratings;
create policy "ratings read own" on public.user_ratings for select to authenticated using (auth.uid() = rater_id);
create policy "ratings insert" on public.user_ratings for insert to authenticated with check (auth.uid() = rater_id and rater_id <> rated_id);
create policy "ratings update own" on public.user_ratings for update to authenticated using (auth.uid() = rater_id);
create policy "ratings delete own" on public.user_ratings for delete to authenticated using (auth.uid() = rater_id);

-- Stop users editing counters/ratings/status directly (triggers still update them)
revoke update on public.profiles from authenticated, anon;
grant update (display_name, avatar_url) on public.profiles to authenticated;
revoke update on public.qenes from authenticated, anon;
grant update (mezmur_title, artist, verse, context) on public.qenes to authenticated;
revoke update on public.solutions from authenticated, anon;
grant update (sem, werq, context, is_accepted) on public.solutions to authenticated;

-- Leaderboard: solved = accepted solutions on someone else's qene
create or replace view public.leaderboard as
select p.id, p.display_name, p.rating_avg, p.rating_count,
  (count(s.id) filter (where s.is_accepted and q.author_id <> s.author_id))::int as solved_count,
  count(s.id)::int as solutions_count,
  coalesce(sum(s.upvotes_count), 0)::int as upvotes
from public.profiles p
join public.solutions s on s.author_id = p.id
join public.qenes q on q.id = s.qene_id
group by p.id;
grant select on public.leaderboard to anon, authenticated;
