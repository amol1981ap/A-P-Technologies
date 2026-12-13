-- Academy · Phase A: learn and track.
-- Paths per position → modules → video lessons. People are assigned a path with a start date;
-- each module has a number of days, so every module gets a due date. The player reports what was
-- really watched; the server merges it into unique seconds (skips, replays and fast-forwarding
-- don't count) and never counts more time than has actually passed.
-- Scoring rules live on each module now so Phase B (tests) needs no rework.

-- ───────── Content ─────────
create table public.academy_paths (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 120),
  position text not null default '' check (length(position) <= 80),
  description text not null default '' check (length(description) <= 2000),
  manager_id uuid references public.profiles (id) on delete set null,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.academy_paths is 'A training path for one position, e.g. Sales Executive. The manager gets alerts and answers questions.';

create table public.academy_modules (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.academy_paths (id) on delete cascade,
  title text not null check (length(trim(title)) between 2 and 120),
  description text not null default '' check (length(description) <= 2000),
  sort int not null default 0,
  days_to_complete int not null default 7 check (days_to_complete between 1 and 365),
  watch_required_pct int not null default 90 check (watch_required_pct between 50 and 100),
  -- Scoring rules (used from Phase B).
  check_questions int not null default 5 check (check_questions between 1 and 20),
  check_pass int not null default 4 check (check_pass between 1 and 20),
  test_questions int not null default 20 check (test_questions between 5 and 50),
  pass_mark int not null default 70 check (pass_mark between 1 and 100),
  weight_attitude int not null default 20 check (weight_attitude between 0 and 100),
  weight_skill int not null default 30 check (weight_skill between 0 and 100),
  weight_knowledge int not null default 50 check (weight_knowledge between 0 and 100),
  max_attempts int not null default 3 check (max_attempts between 1 and 10),
  cooldown_hours int not null default 24 check (cooldown_hours between 0 and 720),
  time_limit_min int not null default 30 check (time_limit_min between 5 and 180),
  retry_rule text not null default 'missed_parts' check (retry_rule in ('missed_parts', 'module')),
  silver_min int not null default 70 check (silver_min between 1 and 100),
  gold_min int not null default 80 check (gold_min between 1 and 100),
  diamond_min int not null default 90 check (diamond_min between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (weight_attitude + weight_skill + weight_knowledge = 100),
  check (check_pass <= check_questions),
  check (silver_min < gold_min and gold_min < diamond_min)
);
create index academy_modules_path on public.academy_modules (path_id, sort);

create table public.academy_lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.academy_modules (id) on delete cascade,
  title text not null check (length(trim(title)) between 2 and 160),
  summary text not null default '' check (length(summary) <= 2000),
  sort int not null default 0,
  source text not null check (source in ('upload', 'youtube')),
  storage_path text,
  youtube_id text check (youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  duration_seconds int check (duration_seconds is null or duration_seconds between 1 and 6 * 3600),
  status text not null default 'draft' check (status in ('draft', 'live')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((source = 'upload' and storage_path is not null) or (source = 'youtube' and youtube_id is not null))
);
create index academy_lessons_module on public.academy_lessons (module_id, sort);

-- ───────── People ─────────
create table public.academy_assignments (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.academy_paths (id) on delete cascade,
  person_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null default ((now() at time zone 'Asia/Kolkata')::date),
  assigned_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (path_id, person_id)
);
create index academy_assignments_person on public.academy_assignments (person_id);

-- What each person really watched of each lesson.
create table public.academy_watch (
  person_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.academy_lessons (id) on delete cascade,
  watched int4multirange not null default '{}',
  unique_seconds int not null default 0,
  learning_seconds int not null default 0,
  last_position int not null default 0,
  last_report_at timestamptz,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (person_id, lesson_id)
);
create index academy_watch_lesson on public.academy_watch (lesson_id);

-- Learning seconds per person per day (India time): pace, streaks and "hours learned".
create table public.academy_activity (
  person_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  seconds int not null default 0,
  primary key (person_id, day)
);

create trigger academy_paths_touch before update on public.academy_paths for each row execute function public.touch_updated_at();
create trigger academy_modules_touch before update on public.academy_modules for each row execute function public.touch_updated_at();
create trigger academy_lessons_touch before update on public.academy_lessons for each row execute function public.touch_updated_at();

-- ───────── Access helpers ─────────
-- Is the signed-in user the manager of this path?
create or replace function private.academy_manages_path(p_path uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.academy_paths p where p.id = p_path and p.manager_id = (select auth.uid()))
    and private.is_member()
$$;
-- Does the signed-in user manage a path this person is on?
create or replace function private.academy_manages_person(p_person uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_member() and exists (
    select 1 from public.academy_assignments a join public.academy_paths p on p.id = a.path_id
    where a.person_id = p_person and p.manager_id = (select auth.uid()))
$$;
-- May the signed-in user see this lesson's video? (live, or owner / manager preview)
create or replace function private.academy_can_view_lesson(p_lesson uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_member() and exists (
    select 1 from public.academy_lessons l join public.academy_modules m on m.id = l.module_id
    where l.id = p_lesson
      and (l.status = 'live' or private.is_owner() or private.academy_manages_path(m.path_id)))
$$;
revoke execute on function private.academy_manages_path(uuid), private.academy_manages_person(uuid), private.academy_can_view_lesson(uuid) from public, anon;
grant execute on function private.academy_manages_path(uuid), private.academy_manages_person(uuid), private.academy_can_view_lesson(uuid) to authenticated;

-- ───────── Row level security ─────────
alter table public.academy_paths enable row level security;
alter table public.academy_modules enable row level security;
alter table public.academy_lessons enable row level security;
alter table public.academy_assignments enable row level security;
alter table public.academy_watch enable row level security;
alter table public.academy_activity enable row level security;

-- The catalogue is open to the whole team (Transparency); drafts only to owner / manager.
create policy "members read paths" on public.academy_paths for select to authenticated using (private.is_member());
create policy "owner adds paths" on public.academy_paths for insert to authenticated with check (private.is_owner());
create policy "owner edits paths" on public.academy_paths for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner deletes paths" on public.academy_paths for delete to authenticated using (private.is_owner());

create policy "members read modules" on public.academy_modules for select to authenticated using (private.is_member());
create policy "owner adds modules" on public.academy_modules for insert to authenticated with check (private.is_owner());
create policy "owner edits modules" on public.academy_modules for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner deletes modules" on public.academy_modules for delete to authenticated using (private.is_owner());

create policy "members read live lessons" on public.academy_lessons for select to authenticated
  using (private.is_member() and (status = 'live' or private.is_owner()
    or private.academy_manages_path((select m.path_id from public.academy_modules m where m.id = module_id))));
create policy "owner adds lessons" on public.academy_lessons for insert to authenticated with check (private.is_owner());
create policy "owner edits lessons" on public.academy_lessons for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner deletes lessons" on public.academy_lessons for delete to authenticated using (private.is_owner());

create policy "own, manager or owner reads assignments" on public.academy_assignments for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_path(path_id)));
create policy "owner assigns" on public.academy_assignments for insert to authenticated with check (private.is_owner());
create policy "owner edits assignments" on public.academy_assignments for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner removes assignments" on public.academy_assignments for delete to authenticated using (private.is_owner());

-- Watch and activity rows are written only by academy_record_watch.
create policy "own, manager or owner reads watch" on public.academy_watch for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));
create policy "own, manager or owner reads activity" on public.academy_activity for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));

-- ───────── Recording what was watched ─────────
-- The player sends one continuous stretch of normal playback every ~15 seconds:
-- from → to (seconds into the video). The server
--   · clips the stretch to the real time since the last report (+25% and 5 s slack), so 4x speed
--     or a faked report cannot add time that has not passed;
--   · merges it into the watched ranges, so replays and skipped parts never count twice;
--   · marks the lesson done once the module's required share (90%) has been watched — and keeps it done.
-- p_duration lets the player fill in a missing video length once.
create or replace function private.academy_record_watch(p_lesson uuid, p_from int, p_to int, p_position int, p_duration int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  today date := (now() at time zone 'Asia/Kolkata')::date;
  les record;
  w public.academy_watch;
  dur int;
  elapsed numeric;
  allowed int;
  piece int;
  new_unique int;
begin
  if me is null or not private.is_member() then raise exception 'Sign in again.'; end if;
  if not private.academy_can_view_lesson(p_lesson) then raise exception 'This lesson is not open to you.'; end if;

  select l.id, l.duration_seconds, m.watch_required_pct into les
  from public.academy_lessons l join public.academy_modules m on m.id = l.module_id where l.id = p_lesson;

  dur := les.duration_seconds;
  if dur is null and p_duration between 1 and 6 * 3600 then
    update public.academy_lessons set duration_seconds = p_duration where id = p_lesson and duration_seconds is null;
    dur := p_duration;
  end if;

  insert into public.academy_watch (person_id, lesson_id) values (me, p_lesson) on conflict do nothing;
  select * into w from public.academy_watch where person_id = me and lesson_id = p_lesson for update;

  p_from := greatest(0, coalesce(p_from, 0));
  p_to := greatest(p_from, coalesce(p_to, p_from));
  if dur is not null then
    p_from := least(p_from, dur);
    p_to := least(p_to, dur);
  end if;

  -- No more than the real time that has passed (first report: at most 30 s).
  elapsed := case when w.last_report_at is null then 30
                  else extract(epoch from (now() - w.last_report_at)) end;
  allowed := floor(elapsed * 1.25 + 5)::int;
  piece := least(p_to - p_from, allowed, 120);
  if piece > 0 then
    w.watched := w.watched + int4multirange(int4range(p_from, p_from + piece));
  end if;

  select coalesce(sum(upper(r) - lower(r)), 0)::int into new_unique from unnest(w.watched) r;

  update public.academy_watch set
    watched = w.watched,
    unique_seconds = new_unique,
    learning_seconds = learning_seconds + greatest(piece, 0),
    last_position = greatest(0, least(coalesce(p_position, p_to), coalesce(dur, p_position, p_to))),
    last_report_at = now(),
    completed_at = coalesce(completed_at,
      case when dur is not null and new_unique >= ceil(dur * les.watch_required_pct / 100.0) then now() end),
    updated_at = now()
  where person_id = me and lesson_id = p_lesson
  returning * into w;

  if piece > 0 then
    insert into public.academy_activity (person_id, day, seconds) values (me, today, piece)
    on conflict (person_id, day) do update set seconds = public.academy_activity.seconds + excluded.seconds;
  end if;

  return jsonb_build_object(
    'unique_seconds', w.unique_seconds,
    'duration_seconds', dur,
    'counted', greatest(piece, 0),
    'completed', w.completed_at is not null);
end $$;
revoke execute on function private.academy_record_watch(uuid, int, int, int, int) from public, anon;
grant execute on function private.academy_record_watch(uuid, int, int, int, int) to authenticated;

-- Public door for the app (runs as the caller; the private function does the checks).
create or replace function public.academy_record_watch(p_lesson uuid, p_from int, p_to int, p_position int, p_duration int default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.academy_record_watch(p_lesson, p_from, p_to, p_position, p_duration)
$$;
revoke execute on function public.academy_record_watch(uuid, int, int, int, int) from public, anon;
grant execute on function public.academy_record_watch(uuid, int, int, int, int) to authenticated;

-- ───────── Progress and pace ─────────
-- One row per assignment the caller may see (own; owner: all; manager: their paths).
-- Due date of each module = start date + the days of that module and all before it.
-- Status: done · not_started · overdue (a module is past its due date) · stalled (no learning
-- for 3 days) · behind (10+ points below the expected share by today) · ahead · on_track.
create or replace function public.academy_progress()
returns table (
  assignment_id uuid, path_id uuid, path_title text, person_id uuid, full_name text,
  start_date date, due_date date, lessons_total int, lessons_done int, pct int, expected_pct int,
  learning_seconds int, last_active date, current_module text, current_module_due date, status text)
language sql stable security invoker set search_path = '' as $$
  with today as (select (now() at time zone 'Asia/Kolkata')::date as d),
  a as (
    select a.* from public.academy_assignments a
  ),
  mods as (
    select m.id, m.path_id, m.title, m.sort,
           sum(m.days_to_complete) over (partition by m.path_id order by m.sort, m.created_at) as cum_days,
           (select count(*) from public.academy_lessons l where l.module_id = m.id and l.status = 'live') as live_lessons
    from public.academy_modules m
  ),
  per_mod as (
    select a.id as assignment_id, a.person_id, mods.id as module_id, mods.title, mods.sort,
           a.start_date + mods.cum_days::int as due,
           mods.live_lessons,
           (select count(*) from public.academy_lessons l join public.academy_watch w
              on w.lesson_id = l.id and w.person_id = a.person_id and w.completed_at is not null
            where l.module_id = mods.id and l.status = 'live') as done_lessons
    from a join mods on mods.path_id = a.path_id
  ),
  agg as (
    select pm.assignment_id,
           sum(pm.live_lessons)::int as total,
           sum(pm.done_lessons)::int as done,
           max(pm.due) as last_due,
           bool_or(pm.due < (select d from today) and pm.done_lessons < pm.live_lessons) as overdue
    from per_mod pm group by pm.assignment_id
  ),
  cur as (
    select distinct on (pm.assignment_id) pm.assignment_id, pm.title, pm.due
    from per_mod pm where pm.done_lessons < pm.live_lessons
    order by pm.assignment_id, pm.sort, pm.due
  )
  select a.id, a.path_id, p.title, a.person_id, pr.full_name, a.start_date,
         coalesce(agg.last_due, a.start_date),
         coalesce(agg.total, 0), coalesce(agg.done, 0),
         case when coalesce(agg.total, 0) = 0 then 0 else (100 * agg.done / agg.total) end,
         x.expected,
         coalesce((select sum(w.learning_seconds) from public.academy_watch w
                   join public.academy_lessons l on l.id = w.lesson_id
                   join public.academy_modules m on m.id = l.module_id
                   where w.person_id = a.person_id and m.path_id = a.path_id), 0)::int,
         (select max(act.day) from public.academy_activity act where act.person_id = a.person_id),
         cur.title, cur.due,
         case
           when coalesce(agg.total, 0) > 0 and agg.done >= agg.total then 'done'
           when a.start_date > (select d from today) then 'not_started'
           when coalesce(agg.overdue, false) then 'overdue'
           when (select d from today) - greatest(a.start_date,
                  coalesce((select max(act.day) from public.academy_activity act where act.person_id = a.person_id), a.start_date)) >= 3
             then 'stalled'
           when coalesce(agg.total, 0) > 0 and (100 * agg.done / agg.total) < x.expected - 10 then 'behind'
           when coalesce(agg.total, 0) > 0 and (100 * agg.done / agg.total) > x.expected + 15 then 'ahead'
           else 'on_track'
         end
  from a
  join public.academy_paths p on p.id = a.path_id
  join public.profiles pr on pr.id = a.person_id
  left join agg on agg.assignment_id = a.id
  left join cur on cur.assignment_id = a.id
  cross join lateral (
    select case
      when agg.last_due is null or agg.last_due <= a.start_date then 0
      else least(100, greatest(0, (100 * ((select d from today) - a.start_date)) / (agg.last_due - a.start_date)))
    end::int as expected
  ) x
  order by pr.full_name, p.title;
$$;
revoke execute on function public.academy_progress() from public, anon;
grant execute on function public.academy_progress() to authenticated;

-- Average and median learning hours per module, counted over people who finished every live
-- lesson of it. Answers "this module takes too long".
create or replace function public.academy_module_time()
returns table (module_id uuid, path_id uuid, title text, finished int, avg_hours numeric, median_hours numeric)
language sql stable security invoker set search_path = '' as $$
  with per_person as (
    select m.id as module_id, w.person_id,
           sum(w.learning_seconds) as secs,
           count(*) filter (where w.completed_at is not null) as done,
           (select count(*) from public.academy_lessons l2 where l2.module_id = m.id and l2.status = 'live') as live
    from public.academy_modules m
    join public.academy_lessons l on l.module_id = m.id and l.status = 'live'
    join public.academy_watch w on w.lesson_id = l.id
    group by m.id, w.person_id
  )
  select m.id, m.path_id, m.title,
         count(pp.person_id) filter (where pp.done >= pp.live and pp.live > 0)::int,
         round((avg(pp.secs) filter (where pp.done >= pp.live and pp.live > 0)) / 3600.0, 1),
         round((percentile_cont(0.5) within group (order by pp.secs) filter (where pp.done >= pp.live and pp.live > 0))::numeric / 3600.0, 1)
  from public.academy_modules m
  left join per_person pp on pp.module_id = m.id
  group by m.id, m.path_id, m.title, m.sort
  order by m.path_id, m.sort;
$$;
revoke execute on function public.academy_module_time() from public, anon;
grant execute on function public.academy_module_time() to authenticated;

-- ───────── Video storage ─────────
-- Private bucket; the app plays files through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('academy-videos', 'academy-videos', false, 524288000,
        array['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp', 'video/x-m4v'])
on conflict (id) do nothing;
create policy "members read academy videos" on storage.objects for select to authenticated
  using (bucket_id = 'academy-videos' and private.is_member());
create policy "owner uploads academy videos" on storage.objects for insert to authenticated
  with check (bucket_id = 'academy-videos' and private.is_owner());
create policy "owner replaces academy videos" on storage.objects for update to authenticated
  using (bucket_id = 'academy-videos' and private.is_owner())
  with check (bucket_id = 'academy-videos' and private.is_owner());
create policy "owner deletes academy videos" on storage.objects for delete to authenticated
  using (bucket_id = 'academy-videos' and private.is_owner());
