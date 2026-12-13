-- Academy · Phase B: transcripts, the ASK question bank, video checks and module tests.
--
-- · Transcripts are timed text for each video (from Sarvam AI, or captions the owner pastes).
-- · Questions are Attitude, Skill or Knowledge, each pointing at the part of the video it comes
--   from. AI drafts start as 'draft'; only 'approved' questions are ever asked.
-- · Staff never read questions or answers from the tables. They get a test only through
--   academy_start_check / academy_start_test, which hand out the question text and choices but
--   never the points. Grading happens here, on the server.
-- · Failing asks for a rewatch of the missed parts (or the whole module, as the module says)
--   before the next attempt opens. The player marks those parts watched as they are watched.

-- ───────── Transcripts ─────────
create table public.academy_transcripts (
  lesson_id uuid primary key references public.academy_lessons (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  source text check (source in ('sarvam', 'captions', 'typed')),
  language text,
  job_id text,
  -- [{ "s": start seconds, "e": end seconds, "t": text }]
  segments jsonb not null default '[]',
  -- [{ "s": start seconds, "title": text }]
  chapters jsonb not null default '[]',
  text text not null default '',
  error text,
  updated_at timestamptz not null default now()
);
create trigger academy_transcripts_touch before update on public.academy_transcripts for each row execute function public.touch_updated_at();

-- ───────── Questions ─────────
create table public.academy_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.academy_lessons (id) on delete cascade,
  ask text not null check (ask in ('attitude', 'skill', 'knowledge')),
  prompt text not null check (length(trim(prompt)) between 5 and 600),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  source_start int check (source_start is null or source_start >= 0),
  source_end int check (source_end is null or source_end >= 0),
  explanation text not null default '' check (length(explanation) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  origin text not null default 'owner' check (origin in ('ai', 'owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source_end is null or source_start is null or source_end >= source_start)
);
create index academy_questions_lesson on public.academy_questions (lesson_id, status);
create trigger academy_questions_touch before update on public.academy_questions for each row execute function public.touch_updated_at();

-- Choices. points: 5 = best answer, 2 = partly right (Attitude situations), 0 = wrong.
create table public.academy_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.academy_questions (id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 300),
  points int not null default 0 check (points between 0 and 5),
  sort int not null default 0
);
create index academy_options_question on public.academy_options (question_id);

-- ───────── Attempts ─────────
create table public.academy_attempts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('check', 'test')),
  module_id uuid not null references public.academy_modules (id) on delete cascade,
  lesson_id uuid references public.academy_lessons (id) on delete cascade,
  question_ids uuid[] not null,
  started_at timestamptz not null default now(),
  due_at timestamptz,
  submitted_at timestamptz,
  score int,
  max_score int,
  -- {"knowledge": {"got": 18, "max": 25, "weight": 50}, ...}
  ask jsonb,
  passed boolean,
  badge text check (badge in ('silver', 'gold', 'diamond')),
  -- [{"question_id", "lesson_id", "start", "end", "ask"}]
  missed jsonb not null default '[]',
  check ((kind = 'check') = (lesson_id is not null))
);
create index academy_attempts_person on public.academy_attempts (person_id, module_id, kind);

create table public.academy_attempt_answers (
  attempt_id uuid not null references public.academy_attempts (id) on delete cascade,
  question_id uuid not null references public.academy_questions (id) on delete cascade,
  option_id uuid references public.academy_options (id) on delete set null,
  points int,
  max_points int,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index academy_attempt_answers_question on public.academy_attempt_answers (question_id);

-- Parts to rewatch after a failed check or test, before the next attempt.
create table public.academy_rewatch (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  attempt_id uuid not null references public.academy_attempts (id) on delete cascade,
  lesson_id uuid not null references public.academy_lessons (id) on delete cascade,
  span int4range not null,
  watched int4multirange not null default '{}',
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index academy_rewatch_open on public.academy_rewatch (person_id, lesson_id) where done_at is null;

-- The manager or owner opening a locked module test again after a talk.
create table public.academy_resets (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  module_id uuid not null references public.academy_modules (id) on delete cascade,
  reset_by uuid references public.profiles (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index academy_resets_person on public.academy_resets (person_id, module_id);

-- ───────── Access ─────────
-- Owner, or the manager of the path this lesson belongs to.
create or replace function private.academy_can_edit_lesson(p_lesson uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_owner() or exists (
    select 1 from public.academy_lessons l join public.academy_modules m on m.id = l.module_id
    where l.id = p_lesson and private.academy_manages_path(m.path_id))
$$;
revoke execute on function private.academy_can_edit_lesson(uuid) from public, anon;
grant execute on function private.academy_can_edit_lesson(uuid) to authenticated;

alter table public.academy_transcripts enable row level security;
alter table public.academy_questions enable row level security;
alter table public.academy_options enable row level security;
alter table public.academy_attempts enable row level security;
alter table public.academy_attempt_answers enable row level security;
alter table public.academy_rewatch enable row level security;
alter table public.academy_resets enable row level security;

-- Transcripts and chapters help everyone who may watch the video.
create policy "viewers read transcripts" on public.academy_transcripts for select to authenticated
  using (private.academy_can_view_lesson(lesson_id));
create policy "editors add transcripts" on public.academy_transcripts for insert to authenticated
  with check (private.academy_can_edit_lesson(lesson_id));
create policy "editors change transcripts" on public.academy_transcripts for update to authenticated
  using (private.academy_can_edit_lesson(lesson_id)) with check (private.academy_can_edit_lesson(lesson_id));
create policy "editors remove transcripts" on public.academy_transcripts for delete to authenticated
  using (private.academy_can_edit_lesson(lesson_id));

-- The question bank is for the owner / manager only.
create policy "editors read questions" on public.academy_questions for select to authenticated
  using (private.academy_can_edit_lesson(lesson_id));
create policy "editors add questions" on public.academy_questions for insert to authenticated
  with check (private.academy_can_edit_lesson(lesson_id));
create policy "editors change questions" on public.academy_questions for update to authenticated
  using (private.academy_can_edit_lesson(lesson_id)) with check (private.academy_can_edit_lesson(lesson_id));
create policy "editors remove questions" on public.academy_questions for delete to authenticated
  using (private.academy_can_edit_lesson(lesson_id));

create policy "editors read options" on public.academy_options for select to authenticated
  using (private.academy_can_edit_lesson((select q.lesson_id from public.academy_questions q where q.id = question_id)));
create policy "editors add options" on public.academy_options for insert to authenticated
  with check (private.academy_can_edit_lesson((select q.lesson_id from public.academy_questions q where q.id = question_id)));
create policy "editors change options" on public.academy_options for update to authenticated
  using (private.academy_can_edit_lesson((select q.lesson_id from public.academy_questions q where q.id = question_id)))
  with check (private.academy_can_edit_lesson((select q.lesson_id from public.academy_questions q where q.id = question_id)));
create policy "editors remove options" on public.academy_options for delete to authenticated
  using (private.academy_can_edit_lesson((select q.lesson_id from public.academy_questions q where q.id = question_id)));

-- Results: the person, their manager and the owner. Written only by the functions below.
create policy "own, manager or owner reads attempts" on public.academy_attempts for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));
create policy "manager or owner reads answers" on public.academy_attempt_answers for select to authenticated
  using (exists (select 1 from public.academy_attempts a where a.id = attempt_id
    and (private.is_owner() or private.academy_manages_person(a.person_id))));
create policy "own, manager or owner reads rewatch" on public.academy_rewatch for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));
create policy "own, manager or owner reads resets" on public.academy_resets for select to authenticated
  using (private.is_member() and (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_person(person_id)));

-- ───────── Watching also ticks off rewatch parts ─────────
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
  seen int4multirange;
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
    seen := int4multirange(int4range(p_from, p_from + piece));
    w.watched := w.watched + seen;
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

    -- Parts to rewatch: count what was just seen inside them; done at 90% of each part.
    update public.academy_rewatch r set watched = r.watched + (seen * int4multirange(r.span))
    where r.person_id = me and r.lesson_id = p_lesson and r.done_at is null and r.span && int4range(p_from, p_from + piece);
    update public.academy_rewatch r set done_at = now()
    where r.person_id = me and r.lesson_id = p_lesson and r.done_at is null
      and (select coalesce(sum(upper(x) - lower(x)), 0) from unnest(r.watched) x) >= ceil((upper(r.span) - lower(r.span)) * 0.9);
  end if;

  return jsonb_build_object(
    'unique_seconds', w.unique_seconds,
    'duration_seconds', dur,
    'counted', greatest(piece, 0),
    'completed', w.completed_at is not null,
    'rewatch_open', (select count(*) from public.academy_rewatch r where r.person_id = me and r.lesson_id = p_lesson and r.done_at is null));
end $$;

-- ───────── Handing out a test ─────────
-- Question text and choices in the attempt's order; never the points. Choices are shuffled the
-- same way every time this attempt is opened.
create or replace function private.academy_attempt_payload(p_attempt uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt_id', a.id, 'kind', a.kind, 'module_id', a.module_id, 'lesson_id', a.lesson_id,
    'started_at', a.started_at, 'due_at', a.due_at, 'now', now(),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'prompt', q.prompt, 'ask', q.ask,
        'chosen', (select ans.option_id from public.academy_attempt_answers ans where ans.attempt_id = a.id and ans.question_id = q.id),
        'options', (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by md5(o.id::text || a.id::text))
                    from public.academy_options o where o.question_id = q.id)
      ) order by x.ord)
      from unnest(a.question_ids) with ordinality x(qid, ord)
      join public.academy_questions q on q.id = x.qid), '[]'::jsonb))
  from public.academy_attempts a where a.id = p_attempt
$$;

-- Failed tests since the last reset, the last failure, and whether it is locked.
create or replace function private.academy_test_record(p_person uuid, p_module uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with m as (select * from public.academy_modules where id = p_module),
  r as (select max(created_at) as at from public.academy_resets where person_id = p_person and module_id = p_module),
  f as (
    select count(*)::int as fails, max(a.submitted_at) as last_fail
    from public.academy_attempts a, r
    where a.person_id = p_person and a.kind = 'test' and a.module_id = p_module
      and a.submitted_at is not null and not a.passed and a.started_at > coalesce(r.at, '-infinity'::timestamptz))
  select jsonb_build_object(
    'attempts_used', f.fails,
    'max_attempts', m.max_attempts,
    'locked', f.fails >= m.max_attempts,
    'next_at', case when f.last_fail is not null and f.fails < m.max_attempts
                    and f.last_fail + make_interval(hours => m.cooldown_hours) > now()
               then f.last_fail + make_interval(hours => m.cooldown_hours) end)
  from m, f
$$;

create or replace function private.academy_start_check(p_lesson uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  les record;
  att public.academy_attempts;
  avail int;
begin
  if me is null or not private.is_member() then raise exception 'Sign in again.'; end if;
  if not private.academy_can_view_lesson(p_lesson) then raise exception 'This lesson is not open to you.'; end if;
  select l.id, l.module_id, m.check_questions into les
  from public.academy_lessons l join public.academy_modules m on m.id = l.module_id where l.id = p_lesson;

  if not exists (select 1 from public.academy_watch w where w.person_id = me and w.lesson_id = p_lesson and w.completed_at is not null) then
    raise exception 'Watch the video first. The check opens once you have watched enough of it.';
  end if;
  if exists (select 1 from public.academy_attempts a where a.person_id = me and a.kind = 'check' and a.lesson_id = p_lesson and a.passed) then
    raise exception 'You have already passed this check.';
  end if;
  if exists (select 1 from public.academy_rewatch r where r.person_id = me and r.lesson_id = p_lesson and r.done_at is null) then
    raise exception 'Rewatch the parts you missed first. They are listed under the video.';
  end if;

  -- An unfinished check from the last 3 hours comes back with the same questions.
  select * into att from public.academy_attempts a
  where a.person_id = me and a.kind = 'check' and a.lesson_id = p_lesson and a.submitted_at is null
    and a.started_at > now() - interval '3 hours'
  order by a.started_at desc limit 1;
  if not found then
    select count(*) into avail from public.academy_questions q where q.lesson_id = p_lesson and q.status = 'approved';
    if avail = 0 then raise exception 'This video has no questions yet.'; end if;
    insert into public.academy_attempts (person_id, kind, module_id, lesson_id, question_ids)
    values (me, 'check', les.module_id, p_lesson,
      array(select q.id from public.academy_questions q where q.lesson_id = p_lesson and q.status = 'approved'
            order by random() limit least(les.check_questions, avail)))
    returning * into att;
  end if;
  return private.academy_attempt_payload(att.id);
end $$;

create or replace function private.academy_start_test(p_module uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  m public.academy_modules;
  att public.academy_attempts;
  rec jsonb;
  total_avail int;
  want int;
  picked uuid[] := '{}';
  g text;
  w int;
begin
  if me is null or not private.is_member() then raise exception 'Sign in again.'; end if;
  select * into m from public.academy_modules where id = p_module;
  if not found then raise exception 'Module not found.'; end if;
  if not (private.is_owner() or private.academy_manages_path(m.path_id)
          or exists (select 1 from public.academy_assignments a where a.path_id = m.path_id and a.person_id = me)) then
    raise exception 'This module is not part of your training.';
  end if;
  if exists (select 1 from public.academy_attempts a where a.person_id = me and a.kind = 'test' and a.module_id = p_module and a.passed) then
    raise exception 'You have already passed this module test.';
  end if;
  if exists (select 1 from public.academy_lessons l where l.module_id = p_module and l.status = 'live'
             and not exists (select 1 from public.academy_watch w where w.lesson_id = l.id and w.person_id = me and w.completed_at is not null)) then
    raise exception 'Watch every video in this module first.';
  end if;
  if exists (select 1 from public.academy_lessons l where l.module_id = p_module and l.status = 'live'
             and exists (select 1 from public.academy_questions q where q.lesson_id = l.id and q.status = 'approved')
             and not exists (select 1 from public.academy_attempts a where a.person_id = me and a.kind = 'check' and a.lesson_id = l.id and a.passed)) then
    raise exception 'Pass the short check after each video first.';
  end if;

  -- A test left open past its time is handed in as it stands.
  perform private.academy_grade(a.id) from public.academy_attempts a
  where a.person_id = me and a.kind = 'test' and a.module_id = p_module and a.submitted_at is null
    and a.due_at < now() - interval '1 minute';

  select * into att from public.academy_attempts a
  where a.person_id = me and a.kind = 'test' and a.module_id = p_module and a.submitted_at is null
  order by a.started_at desc limit 1;
  if found then return private.academy_attempt_payload(att.id); end if;

  rec := private.academy_test_record(me, p_module);
  if (rec ->> 'locked')::boolean then
    raise exception 'All % attempts are used. Your manager can open the test again after a talk with you.', m.max_attempts;
  end if;
  if rec ->> 'next_at' is not null then
    raise exception 'Your next attempt opens on %.',
      to_char(((rec ->> 'next_at')::timestamptz) at time zone 'Asia/Kolkata', 'DD Mon "at" HH12:MI AM');
  end if;
  if exists (select 1 from public.academy_rewatch r join public.academy_lessons l on l.id = r.lesson_id
             where r.person_id = me and l.module_id = p_module and r.done_at is null) then
    raise exception 'Rewatch the parts you missed first. They are listed on the module.';
  end if;

  select count(*) into total_avail
  from public.academy_questions q join public.academy_lessons l on l.id = q.lesson_id
  where l.module_id = p_module and l.status = 'live' and q.status = 'approved';
  if total_avail < 5 then
    raise exception 'This module needs at least 5 approved questions before its test can open.';
  end if;
  want := least(m.test_questions, total_avail);

  -- Attitude / Skill / Knowledge in the module's mix, topped up from any group when one is short.
  foreach g in array array['attitude', 'skill', 'knowledge'] loop
    w := case g when 'attitude' then m.weight_attitude when 'skill' then m.weight_skill else m.weight_knowledge end;
    picked := picked || array(
      select q.id from public.academy_questions q join public.academy_lessons l on l.id = q.lesson_id
      where l.module_id = p_module and l.status = 'live' and q.status = 'approved' and q.ask = g
      order by random() limit round(want * w / 100.0)::int);
  end loop;
  if cardinality(picked) < want then
    picked := picked || array(
      select q.id from public.academy_questions q join public.academy_lessons l on l.id = q.lesson_id
      where l.module_id = p_module and l.status = 'live' and q.status = 'approved' and not (q.id = any (picked))
      order by random() limit want - cardinality(picked));
  end if;
  picked := (array(select x from unnest(picked) x order by random()))[1:want];

  insert into public.academy_attempts (person_id, kind, module_id, question_ids, due_at)
  values (me, 'test', p_module, picked, now() + make_interval(mins => m.time_limit_min))
  returning * into att;
  return private.academy_attempt_payload(att.id);
end $$;

-- Save one answer as the person goes (so a lost connection loses nothing).
create or replace function private.academy_answer(p_attempt uuid, p_question uuid, p_option uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.academy_attempts;
begin
  select * into a from public.academy_attempts where id = p_attempt and person_id = (select auth.uid());
  if not found then raise exception 'Test not found.'; end if;
  if a.submitted_at is not null then raise exception 'This test is already handed in.'; end if;
  if a.due_at is not null and now() > a.due_at + interval '1 minute' then raise exception 'Time is up.'; end if;
  if not (p_question = any (a.question_ids)) then raise exception 'That question is not in this test.'; end if;
  if p_option is not null and not exists (select 1 from public.academy_options o where o.id = p_option and o.question_id = p_question) then
    raise exception 'That answer does not belong to the question.';
  end if;
  insert into public.academy_attempt_answers (attempt_id, question_id, option_id)
  values (p_attempt, p_question, p_option)
  on conflict (attempt_id, question_id) do update set option_id = excluded.option_id, answered_at = now();
end $$;

-- ───────── Grading ─────────
-- What the person sees after handing in: score, the A/S/K split, what to rewatch, attempts left.
create or replace function private.academy_result(p_attempt uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt_id', a.id, 'kind', a.kind, 'module_id', a.module_id, 'lesson_id', a.lesson_id,
    'submitted_at', a.submitted_at, 'score', a.score, 'max_score', a.max_score, 'passed', a.passed,
    'badge', a.badge, 'ask', coalesce(a.ask, '{}'::jsonb), 'pass_mark', m.pass_mark,
    'check_pass', m.check_pass, 'check_questions', m.check_questions,
    'missed', coalesce((
      select jsonb_agg(jsonb_build_object('lesson_id', x.lesson_id, 'lesson_title', l.title, 'start', x.s, 'end', x.e, 'ask', x.ask)
             order by l.sort, x.s nulls first)
      from (select distinct (j ->> 'lesson_id')::uuid as lesson_id, (j ->> 'start')::int as s, (j ->> 'end')::int as e, j ->> 'ask' as ask
            from jsonb_array_elements(a.missed) j) x
      join public.academy_lessons l on l.id = x.lesson_id), '[]'::jsonb),
    'record', case when a.kind = 'test' then private.academy_test_record(a.person_id, a.module_id) end)
  from public.academy_attempts a join public.academy_modules m on m.id = a.module_id
  where a.id = p_attempt
$$;

create or replace function private.academy_grade(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.academy_attempts;
  m public.academy_modules;
  askj jsonb;
  parts numeric;
  wsum numeric;
  v_score int;
  v_max int;
  v_passed boolean;
  v_badge text;
  nq int;
  v_right int;
  missed_j jsonb;
begin
  select * into a from public.academy_attempts where id = p_attempt for update;
  if not found then raise exception 'Test not found.'; end if;
  if a.submitted_at is not null then return private.academy_result(p_attempt); end if;
  select * into m from public.academy_modules where id = a.module_id;

  -- Every question gets a row; unanswered ones score 0.
  insert into public.academy_attempt_answers (attempt_id, question_id, option_id)
  select p_attempt, q, null from unnest(a.question_ids) q
  on conflict (attempt_id, question_id) do nothing;
  update public.academy_attempt_answers ans set
    points = coalesce((select o.points from public.academy_options o where o.id = ans.option_id and o.question_id = ans.question_id), 0),
    max_points = coalesce((select max(o.points) from public.academy_options o where o.question_id = ans.question_id), 0)
  where ans.attempt_id = p_attempt;

  select jsonb_object_agg(t.ask, jsonb_build_object('got', t.got, 'max', t.mx, 'weight', t.w)),
         sum(t.w * t.got / t.mx), sum(t.w)
    into askj, parts, wsum
  from (
    select q.ask,
           (case q.ask when 'attitude' then m.weight_attitude when 'skill' then m.weight_skill else m.weight_knowledge end)::numeric as w,
           sum(ans.points)::numeric as got, sum(ans.max_points)::numeric as mx
    from public.academy_attempt_answers ans join public.academy_questions q on q.id = ans.question_id
    where ans.attempt_id = p_attempt and ans.max_points > 0
    group by q.ask
  ) t;

  select count(*) filter (where ans.max_points > 0), count(*) filter (where ans.max_points > 0 and ans.points >= ans.max_points)
    into nq, v_right
  from public.academy_attempt_answers ans where ans.attempt_id = p_attempt;

  select coalesce(jsonb_agg(jsonb_build_object('question_id', q.id, 'lesson_id', q.lesson_id,
           'start', q.source_start, 'end', q.source_end, 'ask', q.ask)), '[]'::jsonb)
    into missed_j
  from public.academy_attempt_answers ans join public.academy_questions q on q.id = ans.question_id
  where ans.attempt_id = p_attempt and ans.max_points > 0 and ans.points < ans.max_points;

  if a.kind = 'check' then
    v_max := nq;
    v_score := v_right;
    -- Fewer questions than the module asks for: the pass bar shrinks in proportion.
    v_passed := nq > 0 and v_right >= ceil(m.check_pass * nq::numeric / m.check_questions);
  else
    v_max := 100;
    if coalesce(wsum, 0) > 0 then
      v_score := round(100 * parts / wsum);
    else
      select coalesce(round(100.0 * sum(points) / nullif(sum(max_points), 0)), 0) into v_score
      from public.academy_attempt_answers where attempt_id = p_attempt;
    end if;
    v_passed := v_score >= m.pass_mark;
    v_badge := case when not v_passed then null
                    when v_score >= m.diamond_min then 'diamond'
                    when v_score >= m.gold_min then 'gold'
                    when v_score >= m.silver_min then 'silver' end;
  end if;

  update public.academy_attempts set
    submitted_at = now(), score = v_score, max_score = v_max, ask = coalesce(askj, '{}'::jsonb),
    passed = v_passed, badge = v_badge, missed = missed_j
  where id = p_attempt;

  -- Not passed: parts to rewatch before the next attempt.
  if not v_passed then
    if a.kind = 'test' and m.retry_rule = 'module' then
      insert into public.academy_rewatch (person_id, attempt_id, lesson_id, span)
      select a.person_id, a.id, l.id, int4range(0, coalesce(l.duration_seconds, 600))
      from public.academy_lessons l where l.module_id = a.module_id and l.status = 'live';
    else
      insert into public.academy_rewatch (person_id, attempt_id, lesson_id, span)
      select distinct a.person_id, a.id, x.lesson_id, x.span from (
        select q.lesson_id,
               case when q.source_start is null
                    then int4range(0, coalesce(l.duration_seconds, 600))
                    else int4range(greatest(0, q.source_start - 5),
                                   greatest(greatest(0, q.source_start - 5) + 15,
                                            least(coalesce(l.duration_seconds, 6 * 3600), coalesce(q.source_end, q.source_start + 60) + 5)))
               end as span
        from public.academy_attempt_answers ans
        join public.academy_questions q on q.id = ans.question_id
        join public.academy_lessons l on l.id = q.lesson_id
        where ans.attempt_id = a.id and ans.max_points > 0 and ans.points < ans.max_points
      ) x where not isempty(x.span);
    end if;
  end if;

  return private.academy_result(p_attempt);
end $$;

create or replace function private.academy_submit(p_attempt uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.academy_attempts;
  r record;
begin
  select * into a from public.academy_attempts where id = p_attempt and person_id = (select auth.uid());
  if not found then raise exception 'Test not found.'; end if;
  if a.submitted_at is null and (a.due_at is null or now() <= a.due_at + interval '1 minute')
     and p_answers is not null and jsonb_typeof(p_answers) = 'object' then
    for r in select key, value from jsonb_each_text(p_answers) loop
      perform private.academy_answer(p_attempt, r.key::uuid, nullif(r.value, '')::uuid);
    end loop;
  end if;
  return private.academy_grade(p_attempt);
end $$;

-- A past result: the person, their manager or the owner.
create or replace function private.academy_attempt_result(p_attempt uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  who uuid;
begin
  select person_id into who from public.academy_attempts where id = p_attempt;
  if who is null then raise exception 'Result not found.'; end if;
  if not (who = (select auth.uid()) or private.is_owner() or private.academy_manages_person(who)) then
    raise exception 'Result not found.';
  end if;
  return private.academy_result(p_attempt);
end $$;

-- ───────── Where I stand on a path ─────────
create or replace function private.academy_path_state(p_path uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as id)
  select jsonb_build_object(
    'lessons', coalesce((
      select jsonb_object_agg(l.id, jsonb_build_object(
        'questions', (select count(*) from public.academy_questions q where q.lesson_id = l.id and q.status = 'approved'),
        'check_passed', exists (select 1 from public.academy_attempts a where a.person_id = me.id and a.kind = 'check' and a.lesson_id = l.id and a.passed),
        'check_last', (select jsonb_build_object('attempt_id', a.id, 'score', a.score, 'max', a.max_score, 'passed', a.passed, 'at', a.submitted_at)
                       from public.academy_attempts a where a.person_id = me.id and a.kind = 'check' and a.lesson_id = l.id and a.submitted_at is not null
                       order by a.submitted_at desc limit 1),
        'rewatch', coalesce((select jsonb_agg(jsonb_build_object('from', lower(r.span), 'to', upper(r.span),
                               'watched', (select coalesce(sum(upper(x) - lower(x)), 0) from unnest(r.watched) x)) order by lower(r.span))
                             from public.academy_rewatch r where r.person_id = me.id and r.lesson_id = l.id and r.done_at is null), '[]'::jsonb)))
      from public.academy_lessons l join public.academy_modules m on m.id = l.module_id
      where m.path_id = p_path and private.academy_can_view_lesson(l.id)), '{}'::jsonb),
    'modules', coalesce((
      select jsonb_object_agg(m.id, jsonb_build_object(
        'questions', (select count(*) from public.academy_questions q join public.academy_lessons l on l.id = q.lesson_id
                      where l.module_id = m.id and l.status = 'live' and q.status = 'approved'),
        'passed', exists (select 1 from public.academy_attempts a where a.person_id = me.id and a.kind = 'test' and a.module_id = m.id and a.passed),
        'best', (select max(a.score) from public.academy_attempts a where a.person_id = me.id and a.kind = 'test' and a.module_id = m.id and a.submitted_at is not null),
        'badge', (select a.badge from public.academy_attempts a where a.person_id = me.id and a.kind = 'test' and a.module_id = m.id and a.passed
                  order by a.score desc limit 1),
        'last', (select jsonb_build_object('attempt_id', a.id, 'score', a.score, 'passed', a.passed, 'at', a.submitted_at)
                 from public.academy_attempts a where a.person_id = me.id and a.kind = 'test' and a.module_id = m.id and a.submitted_at is not null
                 order by a.submitted_at desc limit 1),
        'open_attempt', (select a.id from public.academy_attempts a where a.person_id = me.id and a.kind = 'test' and a.module_id = m.id
                         and a.submitted_at is null and a.due_at > now() - interval '1 minute' order by a.started_at desc limit 1),
        'rewatch_open', (select count(*) from public.academy_rewatch r join public.academy_lessons l on l.id = r.lesson_id
                         where r.person_id = me.id and l.module_id = m.id and r.done_at is null),
        'record', private.academy_test_record(me.id, m.id)))
      from public.academy_modules m where m.path_id = p_path), '{}'::jsonb))
  from me
  where private.is_member()
$$;

-- ───────── Owner / manager tools ─────────
-- Save a question with its choices in one go (choices are replaced).
create or replace function private.academy_save_question(p jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  qid uuid := nullif(p ->> 'id', '')::uuid;
  les uuid := (p ->> 'lesson_id')::uuid;
  opt jsonb;
  i int := 0;
  best int := 0;
  n int := 0;
begin
  if qid is not null then select lesson_id into les from public.academy_questions where id = qid; end if;
  if les is null or not private.academy_can_edit_lesson(les) then raise exception 'Only the owner or the path manager can change questions.'; end if;
  if jsonb_typeof(p -> 'options') <> 'array' then raise exception 'Add the answer choices.'; end if;
  for opt in select * from jsonb_array_elements(p -> 'options') loop
    if length(trim(coalesce(opt ->> 'label', ''))) > 0 then
      n := n + 1;
      best := greatest(best, coalesce((opt ->> 'points')::int, 0));
    end if;
  end loop;
  if n < 2 then raise exception 'A question needs at least two choices.'; end if;
  if best = 0 then raise exception 'Mark the right answer (5 marks).'; end if;

  if qid is null then
    insert into public.academy_questions (lesson_id, ask, prompt, difficulty, source_start, source_end, explanation, status, origin)
    values (les, p ->> 'ask', trim(p ->> 'prompt'), coalesce(p ->> 'difficulty', 'medium'),
            nullif(p ->> 'source_start', '')::int, nullif(p ->> 'source_end', '')::int,
            coalesce(p ->> 'explanation', ''), coalesce(p ->> 'status', 'draft'), coalesce(p ->> 'origin', 'owner'))
    returning id into qid;
  else
    update public.academy_questions set
      ask = p ->> 'ask', prompt = trim(p ->> 'prompt'), difficulty = coalesce(p ->> 'difficulty', difficulty),
      source_start = nullif(p ->> 'source_start', '')::int, source_end = nullif(p ->> 'source_end', '')::int,
      explanation = coalesce(p ->> 'explanation', explanation), status = coalesce(p ->> 'status', status)
    where id = qid;
    delete from public.academy_options where question_id = qid;
  end if;
  for opt in select * from jsonb_array_elements(p -> 'options') loop
    if length(trim(coalesce(opt ->> 'label', ''))) > 0 then
      i := i + 1;
      insert into public.academy_options (question_id, label, points, sort)
      values (qid, trim(opt ->> 'label'), least(5, greatest(0, coalesce((opt ->> 'points')::int, 0))), i);
    end if;
  end loop;
  return qid;
end $$;

-- Open a locked module test again (owner, or the manager of that person's path).
create or replace function private.academy_reset(p_person uuid, p_module uuid, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  path uuid;
begin
  select path_id into path from public.academy_modules where id = p_module;
  if path is null then raise exception 'Module not found.'; end if;
  if not (private.is_owner() or private.academy_manages_path(path)) then
    raise exception 'Only the owner or the path manager can open a test again.';
  end if;
  insert into public.academy_resets (person_id, module_id, reset_by, note)
  values (p_person, p_module, (select auth.uid()), left(coalesce(p_note, ''), 500));
end $$;

revoke execute on function
  private.academy_attempt_payload(uuid), private.academy_test_record(uuid, uuid), private.academy_result(uuid),
  private.academy_grade(uuid)
  from public, anon, authenticated;
revoke execute on function
  private.academy_start_check(uuid), private.academy_start_test(uuid), private.academy_answer(uuid, uuid, uuid),
  private.academy_submit(uuid, jsonb), private.academy_attempt_result(uuid), private.academy_path_state(uuid),
  private.academy_save_question(jsonb), private.academy_reset(uuid, uuid, text)
  from public, anon;
grant execute on function
  private.academy_start_check(uuid), private.academy_start_test(uuid), private.academy_answer(uuid, uuid, uuid),
  private.academy_submit(uuid, jsonb), private.academy_attempt_result(uuid), private.academy_path_state(uuid),
  private.academy_save_question(jsonb), private.academy_reset(uuid, uuid, text)
  to authenticated;

-- Public doors for the app (run as the caller; the private functions do the checks).
create or replace function public.academy_start_check(p_lesson uuid) returns jsonb
language sql security invoker set search_path = '' as $$ select private.academy_start_check(p_lesson) $$;
create or replace function public.academy_start_test(p_module uuid) returns jsonb
language sql security invoker set search_path = '' as $$ select private.academy_start_test(p_module) $$;
create or replace function public.academy_answer(p_attempt uuid, p_question uuid, p_option uuid) returns void
language sql security invoker set search_path = '' as $$ select private.academy_answer(p_attempt, p_question, p_option) $$;
create or replace function public.academy_submit(p_attempt uuid, p_answers jsonb default null) returns jsonb
language sql security invoker set search_path = '' as $$ select private.academy_submit(p_attempt, p_answers) $$;
create or replace function public.academy_attempt_result(p_attempt uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.academy_attempt_result(p_attempt) $$;
create or replace function public.academy_path_state(p_path uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.academy_path_state(p_path) $$;
create or replace function public.academy_save_question(p jsonb) returns uuid
language sql security invoker set search_path = '' as $$ select private.academy_save_question(p) $$;
create or replace function public.academy_reset(p_person uuid, p_module uuid, p_note text default '') returns void
language sql security invoker set search_path = '' as $$ select private.academy_reset(p_person, p_module, p_note) $$;

revoke execute on function
  public.academy_start_check(uuid), public.academy_start_test(uuid), public.academy_answer(uuid, uuid, uuid),
  public.academy_submit(uuid, jsonb), public.academy_attempt_result(uuid), public.academy_path_state(uuid),
  public.academy_save_question(jsonb), public.academy_reset(uuid, uuid, text)
  from public, anon;
grant execute on function
  public.academy_start_check(uuid), public.academy_start_test(uuid), public.academy_answer(uuid, uuid, uuid),
  public.academy_submit(uuid, jsonb), public.academy_attempt_result(uuid), public.academy_path_state(uuid),
  public.academy_save_question(jsonb), public.academy_reset(uuid, uuid, text)
  to authenticated;

-- ───────── Dashboard: tests, "needs help" and the questions people miss ─────────
drop function public.academy_progress();
create or replace function public.academy_progress()
returns table (
  assignment_id uuid, path_id uuid, path_title text, person_id uuid, full_name text,
  start_date date, due_date date, lessons_total int, lessons_done int, pct int, expected_pct int,
  learning_seconds int, last_active date, current_module text, current_module_due date, status text,
  modules_total int, tests_passed int, avg_score int, failed_tests int, locked_module_id uuid, locked_module text)
language sql stable security invoker set search_path = '' as $$
  with today as (select (now() at time zone 'Asia/Kolkata')::date as d),
  a as (select a.* from public.academy_assignments a),
  mods as (
    select m.id, m.path_id, m.title, m.sort, m.max_attempts,
           sum(m.days_to_complete) over (partition by m.path_id order by m.sort, m.created_at) as cum_days,
           (select count(*) from public.academy_lessons l where l.module_id = m.id and l.status = 'live') as live_lessons
    from public.academy_modules m
  ),
  per_mod as (
    select a.id as assignment_id, a.person_id, mods.id as module_id, mods.title, mods.sort, mods.max_attempts,
           a.start_date + mods.cum_days::int as due,
           mods.live_lessons,
           (select count(*) from public.academy_lessons l join public.academy_watch w
              on w.lesson_id = l.id and w.person_id = a.person_id and w.completed_at is not null
            where l.module_id = mods.id and l.status = 'live') as done_lessons,
           (select max(t.score) from public.academy_attempts t
             where t.person_id = a.person_id and t.kind = 'test' and t.module_id = mods.id and t.passed) as passed_score,
           (select count(*) from public.academy_attempts t
             where t.person_id = a.person_id and t.kind = 'test' and t.module_id = mods.id and t.submitted_at is not null and not t.passed
               and t.started_at > coalesce((select max(r.created_at) from public.academy_resets r
                                            where r.person_id = a.person_id and r.module_id = mods.id), '-infinity'::timestamptz)) as fails
    from a join mods on mods.path_id = a.path_id
  ),
  agg as (
    select pm.assignment_id,
           sum(pm.live_lessons)::int as total,
           sum(pm.done_lessons)::int as done,
           max(pm.due) as last_due,
           bool_or(pm.due < (select d from today) and pm.done_lessons < pm.live_lessons) as overdue,
           count(*) filter (where pm.live_lessons > 0)::int as modules_total,
           count(pm.passed_score)::int as tests_passed,
           round(avg(pm.passed_score))::int as avg_score,
           sum(case when pm.passed_score is null then pm.fails else 0 end)::int as failed_tests
    from per_mod pm group by pm.assignment_id
  ),
  cur as (
    select distinct on (pm.assignment_id) pm.assignment_id, pm.title, pm.due
    from per_mod pm where pm.done_lessons < pm.live_lessons
    order by pm.assignment_id, pm.sort, pm.due
  ),
  lockd as (
    select distinct on (pm.assignment_id) pm.assignment_id, pm.module_id, pm.title
    from per_mod pm where pm.passed_score is null and pm.fails >= pm.max_attempts
    order by pm.assignment_id, pm.sort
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
           when coalesce(agg.total, 0) > 0 and agg.done >= agg.total
                and coalesce(agg.tests_passed, 0) >= coalesce(agg.modules_total, 0) then 'done'
           when a.start_date > (select d from today) then 'not_started'
           when lockd.module_id is not null or coalesce(agg.failed_tests, 0) >= 2 then 'needs_help'
           when coalesce(agg.overdue, false) then 'overdue'
           when (select d from today) - greatest(a.start_date,
                  coalesce((select max(act.day) from public.academy_activity act where act.person_id = a.person_id), a.start_date)) >= 3
             then 'stalled'
           when coalesce(agg.total, 0) > 0 and (100 * agg.done / agg.total) < x.expected - 10 then 'behind'
           when coalesce(agg.total, 0) > 0 and (100 * agg.done / agg.total) > x.expected + 15 then 'ahead'
           else 'on_track'
         end,
         coalesce(agg.modules_total, 0), coalesce(agg.tests_passed, 0), agg.avg_score, coalesce(agg.failed_tests, 0),
         lockd.module_id, lockd.title
  from a
  join public.academy_paths p on p.id = a.path_id
  join public.profiles pr on pr.id = a.person_id
  left join agg on agg.assignment_id = a.id
  left join cur on cur.assignment_id = a.id
  left join lockd on lockd.assignment_id = a.id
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

-- Questions people get wrong most (owner / manager see the answers they may see).
create or replace function public.academy_missed_questions(p_limit int default 10)
returns table (question_id uuid, prompt text, ask text, lesson_id uuid, lesson_title text, source_start int, asked int, wrong int)
language sql stable security invoker set search_path = '' as $$
  select q.id, q.prompt, q.ask, l.id, l.title, q.source_start,
         count(*)::int as asked,
         count(*) filter (where ans.points < ans.max_points)::int as wrong
  from public.academy_attempt_answers ans
  join public.academy_attempts t on t.id = ans.attempt_id and t.submitted_at is not null
  join public.academy_questions q on q.id = ans.question_id
  join public.academy_lessons l on l.id = q.lesson_id
  where ans.max_points > 0
  group by q.id, q.prompt, q.ask, l.id, l.title, q.source_start
  having count(*) filter (where ans.points < ans.max_points) > 0
  order by count(*) filter (where ans.points < ans.max_points)::numeric / count(*) desc, count(*) desc
  limit greatest(1, least(p_limit, 50));
$$;
revoke execute on function public.academy_missed_questions(int) from public, anon;
grant execute on function public.academy_missed_questions(int) to authenticated;
