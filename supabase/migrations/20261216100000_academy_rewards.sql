-- Academy · Phase C: rewards.
-- A points ledger that only the server writes (every point has a reason and a date and nothing
-- can be quietly edited), career levels set by the owner, certificates with a verify code, and
-- the Transparency Centre: everyone's training and work numbers side by side.
-- Salary is not stored anywhere; wrong answers and asked questions are never shown here.

-- ───────── Points ledger ─────────
create table public.academy_points (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  points int not null check (points between -5000 and 5000 and points <> 0),
  kind text not null check (kind in ('video', 'check', 'module', 'first_try', 'on_time', 'adjust')),
  ref_id uuid,
  reason text not null check (length(trim(reason)) between 2 and 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.academy_points is 'Every point earned in the Academy, with its reason. Written only by the server; owner corrections are new rows of kind adjust.';
-- An achievement pays once, however often the trigger fires.
create unique index academy_points_once on public.academy_points (person_id, kind, ref_id) where kind <> 'adjust';
create index academy_points_person on public.academy_points (person_id, created_at desc);

-- ───────── Levels ─────────
create table public.academy_levels (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 60),
  min_points int not null default 0 check (min_points between 0 and 1000000),
  needs_path boolean not null default false,
  min_avg int check (min_avg between 1 and 100),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.academy_levels is 'Career levels. Reaching one makes a person "eligible for review"; increments stay the owner''s decision.';
create trigger academy_levels_touch before update on public.academy_levels for each row execute function public.touch_updated_at();

insert into public.academy_levels (title, min_points, needs_path, min_avg, sort) values
  ('Trainee', 0, false, null, 1),
  ('Executive', 500, true, null, 2),
  ('Senior', 1500, true, 80, 3);

-- The owner's decision after a talk: "reviewed for Executive". Kept, never edited.
create table public.academy_level_reviews (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  level_id uuid not null references public.academy_levels (id) on delete cascade,
  note text not null default '' check (length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index academy_level_reviews_person on public.academy_level_reviews (person_id, created_at desc);

-- ───────── Certificates ─────────
create sequence private.academy_cert_no;

create table public.academy_certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  person_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('module', 'path')),
  path_id uuid references public.academy_paths (id) on delete set null,
  module_id uuid references public.academy_modules (id) on delete set null,
  -- Copied at issue so a certificate keeps saying what it said, even after renames.
  person_name text not null,
  title text not null,
  path_title text not null,
  signed_by text not null default '',
  score int,
  badge text check (badge in ('silver', 'gold', 'diamond')),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text
);
comment on table public.academy_certificates is 'Module and path certificates. The code is printed on the PDF and checked on the website.';
create unique index academy_certificates_module on public.academy_certificates (person_id, module_id) where kind = 'module';
create unique index academy_certificates_path on public.academy_certificates (person_id, path_id) where kind = 'path';

-- ───────── Row level security ─────────
alter table public.academy_points enable row level security;
alter table public.academy_levels enable row level security;
alter table public.academy_level_reviews enable row level security;
alter table public.academy_certificates enable row level security;

create policy "own, manager or owner reads points" on public.academy_points for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));

create policy "members read levels" on public.academy_levels for select to authenticated using (private.is_member());
create policy "owner adds levels" on public.academy_levels for insert to authenticated with check (private.is_owner());
create policy "owner edits levels" on public.academy_levels for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner deletes levels" on public.academy_levels for delete to authenticated using (private.is_owner());

create policy "own or owner reads level reviews" on public.academy_level_reviews for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner()));
create policy "owner records level reviews" on public.academy_level_reviews for insert to authenticated
  with check (private.is_owner() and created_by = (select auth.uid()));

create policy "own, manager or owner reads certificates" on public.academy_certificates for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));

-- ───────── Awarding (server only) ─────────
create or replace function private.academy_award(p_person uuid, p_kind text, p_ref uuid, p_points int, p_reason text)
returns void language sql security definer set search_path = '' as $$
  insert into public.academy_points (person_id, kind, ref_id, points, reason)
  values (p_person, p_kind, p_ref, p_points, left(p_reason, 200))
  on conflict (person_id, kind, ref_id) where kind <> 'adjust' do nothing;
$$;

-- Due date of a module for a person: start date + the days of this module and every one before it.
create or replace function private.academy_module_due(p_person uuid, p_module uuid)
returns date language sql stable security definer set search_path = '' as $$
  select min(a.start_date + x.cum::int)
  from public.academy_modules m
  join public.academy_assignments a on a.path_id = m.path_id and a.person_id = p_person
  cross join lateral (
    select sum(m2.days_to_complete) as cum from public.academy_modules m2
    where m2.path_id = m.path_id and (m2.sort, m2.created_at) <= (m.sort, m.created_at)
  ) x
  where m.id = p_module
$$;

create or replace function private.academy_badge_for(p_score numeric, p_silver int, p_gold int, p_diamond int)
returns text language sql immutable set search_path = '' as $$
  select case when p_score is null then null
              when p_score >= p_diamond then 'diamond'
              when p_score >= p_gold then 'gold'
              when p_score >= p_silver then 'silver' end
$$;

create or replace function private.academy_issue(p_person uuid, p_kind text, p_path uuid, p_module uuid, p_title text, p_score int, p_badge text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
begin
  if p_kind = 'module' and exists (select 1 from public.academy_certificates c where c.person_id = p_person and c.kind = 'module' and c.module_id = p_module) then return; end if;
  if p_kind = 'path' and exists (select 1 from public.academy_certificates c where c.person_id = p_person and c.kind = 'path' and c.path_id = p_path) then return; end if;
  -- APT-ACD-2026-0042-7KQ2: running number plus four random characters, so codes can't be guessed in order.
  v_code := 'APT-ACD-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-'
            || lpad(nextval('private.academy_cert_no')::text, 4, '0') || '-'
            || upper(substr(md5(gen_random_uuid()::text), 1, 4));
  insert into public.academy_certificates (code, person_id, kind, path_id, module_id, person_name, title, path_title, signed_by, score, badge)
  select v_code, p_person, p_kind, p_path, p_module, pr.full_name, p_title, pa.title,
         coalesce((select o.full_name from public.profiles o where o.role = 'owner' and o.active order by o.created_at limit 1), ''),
         p_score, p_badge
  from public.profiles pr, public.academy_paths pa
  where pr.id = p_person and pa.id = p_path
  on conflict do nothing;
end $$;

-- Every live video watched, every check with questions passed, every module test that exists passed.
create or replace function private.academy_path_complete(p_person uuid, p_path uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  with mods as (
    select m.id from public.academy_modules m
    where m.path_id = p_path and exists (select 1 from public.academy_lessons l where l.module_id = m.id and l.status = 'live')
  )
  select exists (select 1 from mods)
    and not exists (
      select 1 from mods
      join public.academy_lessons l on l.module_id = mods.id and l.status = 'live'
      where not exists (select 1 from public.academy_watch w where w.person_id = p_person and w.lesson_id = l.id and w.completed_at is not null)
         or (exists (select 1 from public.academy_questions q where q.lesson_id = l.id and q.status = 'approved')
             and not exists (select 1 from public.academy_attempts a where a.person_id = p_person and a.kind = 'check' and a.lesson_id = l.id and a.passed)))
    and not exists (
      select 1 from mods
      where (select count(*) from public.academy_questions q join public.academy_lessons l on l.id = q.lesson_id
             where l.module_id = mods.id and l.status = 'live' and q.status = 'approved') >= 5
        and not exists (select 1 from public.academy_attempts a where a.person_id = p_person and a.kind = 'test' and a.module_id = mods.id and a.passed))
$$;

-- After any step: issue a path certificate for each assigned path that is now complete.
create or replace function private.academy_check_paths(p_person uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_avg numeric;
  v_badge text;
begin
  for r in
    select a.path_id, p.title from public.academy_assignments a join public.academy_paths p on p.id = a.path_id
    where a.person_id = p_person
      and not exists (select 1 from public.academy_certificates c where c.person_id = p_person and c.kind = 'path' and c.path_id = a.path_id)
  loop
    if private.academy_path_complete(p_person, r.path_id) then
      select round(avg(t.best)),
             private.academy_badge_for(avg(t.best), round(avg(t.silver_min))::int, round(avg(t.gold_min))::int, round(avg(t.diamond_min))::int)
        into v_avg, v_badge
      from (
        select m.silver_min, m.gold_min, m.diamond_min,
               (select max(a.score) from public.academy_attempts a
                 where a.person_id = p_person and a.kind = 'test' and a.module_id = m.id and a.passed) as best
        from public.academy_modules m where m.path_id = r.path_id
      ) t where t.best is not null;
      perform private.academy_issue(p_person, 'path', r.path_id, null, r.title, v_avg::int, v_badge);
    end if;
  end loop;
end $$;

-- Watching a video to the end: 10 points.
create or replace function private.academy_on_watch_done()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.completed_at is not null and old.completed_at is null then
    perform private.academy_award(new.person_id, 'video', new.lesson_id, 10,
      'Watched “' || (select l.title from public.academy_lessons l where l.id = new.lesson_id) || '”');
    perform private.academy_check_paths(new.person_id);
  end if;
  return null;
end $$;

-- Passing a check (10), a module test (100), on the first try (+25), by the due date (+10).
create or replace function private.academy_pass_rewards(p_attempt uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t public.academy_attempts;
  m public.academy_modules;
  v_due date;
begin
  select * into t from public.academy_attempts where id = p_attempt;
  if not found or not coalesce(t.passed, false) or t.submitted_at is null then return; end if;
  if t.kind = 'check' then
    perform private.academy_award(t.person_id, 'check', t.lesson_id, 10,
      'Passed the check on “' || (select l.title from public.academy_lessons l where l.id = t.lesson_id) || '”');
  else
    select * into m from public.academy_modules where id = t.module_id;
    perform private.academy_award(t.person_id, 'module', m.id, 100, 'Passed the “' || m.title || '” test with ' || t.score);
    if not exists (select 1 from public.academy_attempts a
                   where a.person_id = t.person_id and a.kind = 'test' and a.module_id = m.id
                     and a.submitted_at is not null and a.id <> t.id and a.submitted_at < t.submitted_at) then
      perform private.academy_award(t.person_id, 'first_try', m.id, 25, 'Passed “' || m.title || '” on the first try');
    end if;
    v_due := private.academy_module_due(t.person_id, m.id);
    if v_due is not null and (t.submitted_at at time zone 'Asia/Kolkata')::date <= v_due then
      perform private.academy_award(t.person_id, 'on_time', m.id, 10, 'Finished “' || m.title || '” by the due date');
    end if;
    perform private.academy_issue(t.person_id, 'module', m.path_id, m.id, m.title, t.score, t.badge);
  end if;
  perform private.academy_check_paths(t.person_id);
end $$;

create or replace function private.academy_on_pass()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.passed and new.submitted_at is not null and not coalesce(old.passed, false) then
    perform private.academy_pass_rewards(new.id);
  end if;
  return null;
end $$;

create trigger academy_watch_done after update of completed_at on public.academy_watch
  for each row execute function private.academy_on_watch_done();
create trigger academy_attempt_passed after update of passed on public.academy_attempts
  for each row execute function private.academy_on_pass();

-- ───────── Owner actions ─────────
create or replace function private.academy_adjust_points(p_person uuid, p_points int, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'Only the owner can add or take away points.'; end if;
  if coalesce(p_points, 0) = 0 then raise exception 'Enter the points to add or take away.'; end if;
  if length(trim(coalesce(p_reason, ''))) < 2 then raise exception 'Write the reason. Everyone sees it in the points history.'; end if;
  insert into public.academy_points (person_id, kind, ref_id, points, reason, created_by)
  values (p_person, 'adjust', null, p_points, trim(p_reason), auth.uid());
end $$;

create or replace function private.academy_revoke_certificate(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'Only the owner can withdraw a certificate.'; end if;
  update public.academy_certificates set revoked_at = now(), revoked_reason = left(trim(coalesce(p_reason, '')), 300)
  where id = p_id and revoked_at is null;
end $$;

-- ───────── Transparency Centre ─────────
-- Everyone sees everyone's training and work numbers. Nothing about answers, questions or pay.
create or replace function private.academy_transparency(p_from date, p_to date)
returns table (
  person_id uuid, full_name text, role text, path_title text,
  lessons_total int, lessons_done int, pct int, modules_total int, tests_passed int, avg_score int,
  silver int, gold int, diamond int, certificates int,
  points_total int, points_period int,
  level_title text, level_sort int, next_level_title text, next_level_points int, next_level_needs text,
  review_due boolean,
  calls int, connected int, quotes int, orders int,
  tasks_done int, tasks_on_time int, tasks_overdue int, reports_sent int, report_days int,
  learning_seconds_period int, last_active date)
language sql stable security definer set search_path = '' as $$
  with span as (
    select (p_from::timestamp at time zone 'Asia/Kolkata') as t0,
           ((p_to + 1)::timestamp at time zone 'Asia/Kolkata') as t1,
           (now() at time zone 'Asia/Kolkata')::date as today
  ),
  people as (
    select p.id, p.full_name, p.role::text as role from public.profiles p
    where p.active and (p.role <> 'owner' or exists (select 1 from public.academy_assignments a where a.person_id = p.id))
  ),
  train as (
    select pe.id,
           (select string_agg(pa.title, ', ' order by pa.sort) from public.academy_assignments a join public.academy_paths pa on pa.id = a.path_id where a.person_id = pe.id) as path_title,
           (select count(*) from public.academy_assignments a join public.academy_modules m on m.path_id = a.path_id
              join public.academy_lessons l on l.module_id = m.id and l.status = 'live' where a.person_id = pe.id)::int as lessons_total,
           (select count(*) from public.academy_assignments a join public.academy_modules m on m.path_id = a.path_id
              join public.academy_lessons l on l.module_id = m.id and l.status = 'live'
              join public.academy_watch w on w.lesson_id = l.id and w.person_id = pe.id and w.completed_at is not null
            where a.person_id = pe.id)::int as lessons_done,
           (select count(*) from public.academy_assignments a join public.academy_modules m on m.path_id = a.path_id
            where a.person_id = pe.id and exists (select 1 from public.academy_lessons l where l.module_id = m.id and l.status = 'live'))::int as modules_total
    from people pe
  ),
  best as (
    select a.person_id, a.module_id, max(a.score) as score,
           (array_agg(a.badge order by a.score desc))[1] as badge
    from public.academy_attempts a where a.kind = 'test' and a.passed group by a.person_id, a.module_id
  ),
  pts as (
    select pe.id,
           coalesce((select sum(x.points) from public.academy_points x where x.person_id = pe.id), 0)::int as total,
           coalesce((select sum(x.points) from public.academy_points x, span where x.person_id = pe.id and x.created_at >= span.t0 and x.created_at < span.t1), 0)::int as period
    from people pe
  ),
  lvl as (
    select pe.id, cur.title, cur.sort, nxt.title as next_title,
           greatest(0, nxt.min_points - pts.total) as next_points,
           case when nxt.id is null then null
                else concat_ws(' · ',
                  case when pts.total < nxt.min_points then (nxt.min_points - pts.total) || ' points' end,
                  case when nxt.needs_path and not has_path.v then 'finish the path' end,
                  case when nxt.min_avg is not null and coalesce(avg_s.v, 0) < nxt.min_avg then 'average ' || nxt.min_avg || '+' end)
           end as needs,
           (cur.sort > coalesce((select max(l2.sort) from public.academy_level_reviews r join public.academy_levels l2 on l2.id = r.level_id where r.person_id = pe.id),
                                (select min(l3.sort) from public.academy_levels l3))) as review_due
    from people pe
    join pts on pts.id = pe.id
    cross join lateral (select exists (select 1 from public.academy_certificates c where c.person_id = pe.id and c.kind = 'path' and c.revoked_at is null) as v) has_path
    cross join lateral (select avg(b.score) as v from best b where b.person_id = pe.id) avg_s
    left join lateral (
      select l.* from public.academy_levels l
      where l.min_points <= pts.total and (not l.needs_path or has_path.v) and (l.min_avg is null or coalesce(avg_s.v, 0) >= l.min_avg)
      order by l.sort desc limit 1) cur on true
    left join lateral (
      select l.* from public.academy_levels l where l.sort > coalesce(cur.sort, -1) order by l.sort limit 1) nxt on true
  )
  select pe.id, pe.full_name, pe.role, tr.path_title,
         tr.lessons_total, tr.lessons_done,
         case when tr.lessons_total = 0 then 0 else 100 * tr.lessons_done / tr.lessons_total end,
         tr.modules_total,
         (select count(*) from best b where b.person_id = pe.id)::int,
         (select round(avg(b.score)) from best b where b.person_id = pe.id)::int,
         (select count(*) from best b where b.person_id = pe.id and b.badge = 'silver')::int,
         (select count(*) from best b where b.person_id = pe.id and b.badge = 'gold')::int,
         (select count(*) from best b where b.person_id = pe.id and b.badge = 'diamond')::int,
         (select count(*) from public.academy_certificates c where c.person_id = pe.id and c.revoked_at is null)::int,
         pts.total, pts.period,
         lvl.title, lvl.sort, lvl.next_title, lvl.next_points, nullif(lvl.needs, ''),
         case when private.is_owner() then coalesce(lvl.review_due, false) end,
         (select count(*) from public.lead_calls c, span where c.called_by = pe.id and c.called_at >= span.t0 and c.called_at < span.t1)::int,
         (select count(*) from public.lead_calls c, span where c.called_by = pe.id and c.called_at >= span.t0 and c.called_at < span.t1
            and c.outcome in ('interested', 'not_interested', 'call_back', 'send_quote', 'order_placed', 'not_now'))::int,
         (select count(*) from public.quotes q, span where q.created_by = pe.id and q.sent_at >= span.t0 and q.sent_at < span.t1)::int,
         (select count(distinct s.lead_id) from public.lead_stage_changes s, span
            where s.changed_by = pe.id and s.to_status = 'won' and s.changed_at >= span.t0 and s.changed_at < span.t1)::int,
         (select count(*) from public.tasks t, span where t.assigned_to = pe.id and t.status = 'done' and t.done_at >= span.t0 and t.done_at < span.t1)::int,
         (select count(*) from public.tasks t, span where t.assigned_to = pe.id and t.status = 'done' and t.done_at >= span.t0 and t.done_at < span.t1
            and (t.due_date is null or (t.done_at at time zone 'Asia/Kolkata')::date <= t.due_date))::int,
         (select count(*) from public.tasks t, span where t.assigned_to = pe.id and t.status = 'open' and t.due_date < span.today)::int,
         (select count(*) from public.daily_reports d where d.user_id = pe.id and d.day between p_from and p_to)::int,
         (select count(*) from generate_series(p_from, least(p_to, (select today from span)), '1 day') g(d) where extract(isodow from g.d) < 7)::int,
         coalesce((select sum(act.seconds) from public.academy_activity act where act.person_id = pe.id and act.day between p_from and p_to), 0)::int,
         (select max(act.day) from public.academy_activity act where act.person_id = pe.id)
  from people pe
  join train tr on tr.id = pe.id
  join pts on pts.id = pe.id
  join lvl on lvl.id = pe.id
  where private.is_member()
  order by pts.period desc, pts.total desc, pe.full_name
$$;

revoke execute on function
  private.academy_award(uuid, text, uuid, int, text), private.academy_module_due(uuid, uuid),
  private.academy_badge_for(numeric, int, int, int),
  private.academy_issue(uuid, text, uuid, uuid, text, int, text), private.academy_path_complete(uuid, uuid),
  private.academy_check_paths(uuid), private.academy_pass_rewards(uuid),
  private.academy_on_watch_done(), private.academy_on_pass()
  from public, anon, authenticated;
revoke execute on function
  private.academy_adjust_points(uuid, int, text), private.academy_revoke_certificate(uuid, text),
  private.academy_transparency(date, date)
  from public, anon;
grant execute on function
  private.academy_adjust_points(uuid, int, text), private.academy_revoke_certificate(uuid, text),
  private.academy_transparency(date, date)
  to authenticated;

create or replace function public.academy_adjust_points(p_person uuid, p_points int, p_reason text) returns void
  language sql security invoker set search_path = '' as $$ select private.academy_adjust_points(p_person, p_points, p_reason) $$;
create or replace function public.academy_revoke_certificate(p_id uuid, p_reason text default '') returns void
  language sql security invoker set search_path = '' as $$ select private.academy_revoke_certificate(p_id, p_reason) $$;
create or replace function public.academy_transparency(p_from date, p_to date)
returns table (
  person_id uuid, full_name text, role text, path_title text,
  lessons_total int, lessons_done int, pct int, modules_total int, tests_passed int, avg_score int,
  silver int, gold int, diamond int, certificates int,
  points_total int, points_period int,
  level_title text, level_sort int, next_level_title text, next_level_points int, next_level_needs text,
  review_due boolean,
  calls int, connected int, quotes int, orders int,
  tasks_done int, tasks_on_time int, tasks_overdue int, reports_sent int, report_days int,
  learning_seconds_period int, last_active date)
  language sql stable security invoker set search_path = '' as $$ select * from private.academy_transparency(p_from, p_to) $$;

revoke execute on function
  public.academy_adjust_points(uuid, int, text), public.academy_revoke_certificate(uuid, text),
  public.academy_transparency(date, date)
  from public, anon;
grant execute on function
  public.academy_adjust_points(uuid, int, text), public.academy_revoke_certificate(uuid, text),
  public.academy_transparency(date, date)
  to authenticated;

-- ───────── Points and certificates already earned before this update ─────────
do $$
declare r record;
begin
  for r in select w.person_id, w.lesson_id, l.title from public.academy_watch w join public.academy_lessons l on l.id = w.lesson_id
           where w.completed_at is not null loop
    perform private.academy_award(r.person_id, 'video', r.lesson_id, 10, 'Watched “' || r.title || '”');
  end loop;
  for r in select a.id from public.academy_attempts a where a.passed and a.submitted_at is not null order by a.submitted_at loop
    perform private.academy_pass_rewards(r.id);
  end loop;
  for r in select distinct a.person_id from public.academy_assignments a loop
    perform private.academy_check_paths(r.person_id);
  end loop;
end $$;
