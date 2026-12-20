-- Hiring Phase 3: round 2 (the task and the career walk), the offer, and joining.
-- Round 2 is readable by the hiring team; the offer (pay) is owner only.

-- ───────── Round 2 ─────────
-- The career-walk questions live in the database (seeded separately) so they can be edited.
create table public.hiring_walk_questions (
  mode text not null check (mode in ('experienced', 'fresher')),
  sort int not null check (sort between 1 and 12),
  prompt text not null check (length(btrim(prompt)) between 5 and 500),
  primary key (mode, sort)
);
alter table public.hiring_walk_questions enable row level security;
create policy "hiring members read walk questions" on public.hiring_walk_questions for select to authenticated
  using (private.hiring_member());
create policy "owner edits walk questions" on public.hiring_walk_questions for all to authenticated
  using (private.is_owner()) with check (private.is_owner());

create table public.hiring_l2 (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.hiring_applications (id) on delete cascade,
  interviewer_id uuid references public.profiles (id) on delete set null,
  -- The round 2 task (role play on the call, or a written / hands-on task with a 24-hour deadline)
  task_kind text not null check (task_kind in ('roleplay', 'written', 'practical')),
  task_consent text check (task_consent in ('yes', 'no')),
  task_sent_at timestamptz,
  task_due_at timestamptz,
  task_received_at timestamptz,
  -- One entry per group of the position's round 2 test: true = pass, false = fail, null = not scored
  task_groups jsonb not null default '[]'::jsonb check (jsonb_typeof(task_groups) = 'array'),
  task_knockout boolean not null default false,
  task_passed int,
  task_verdict text check (task_verdict in ('proceed', 'hold', 'reject')),
  task_notes text not null default '' check (length(task_notes) <= 4000),
  -- The career walk: [{company, years, answers[], boss 1-10, role A/B/C, will, values, results 1-5}]
  walk_mode text not null default 'experienced' check (walk_mode in ('experienced', 'fresher')),
  walk jsonb not null default '[]'::jsonb check (jsonb_typeof(walk) = 'array'),
  will_pct numeric(5, 1),
  values_pct numeric(5, 1),
  results_pct numeric(5, 1),
  weighted numeric(5, 1),
  a_roles int not null default 0,
  b_roles int not null default 0,
  c_roles int not null default 0,
  avg_boss numeric(4, 1),
  integrity_ko boolean not null default false,
  band text check (band in ('A', 'B', 'C')),
  strengths text not null default '' check (length(strengths) <= 4000),
  concerns text not null default '' check (length(concerns) <= 4000),
  recommendation text not null default '' check (length(recommendation) <= 4000),
  decision text check (decision in ('offer', 'hold', 'reject')),
  status text not null default 'draft' check (status in ('draft', 'done')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
create trigger hiring_l2_touch before update on public.hiring_l2 for each row execute function public.touch_updated_at();
alter table public.hiring_l2 enable row level security;
create policy "hiring members read l2" on public.hiring_l2 for select to authenticated
  using (private.hiring_member());

create or replace function private.hiring_can_l2()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_owner() or (private.is_member() and exists (
    select 1 from public.hiring_members m where m.user_id = (select auth.uid()) and m.can_l2))
$$;

-- Round 2 task: 4 or 5 groups passed → proceed, 3 → hold, fewer → reject; a knockout rejects.
create or replace function private.hiring_task_verdict(p_groups jsonb, p_total int, p_knockout boolean, p_consent text)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  passed int := 0;
  answered int := 0;
  v jsonb;
begin
  for v in select value from jsonb_array_elements(coalesce(p_groups, '[]'::jsonb)) loop
    if v = 'true'::jsonb then passed := passed + 1; answered := answered + 1;
    elsif v = 'false'::jsonb then answered := answered + 1; end if;
  end loop;
  if p_consent = 'no' then return jsonb_build_object('passed', passed, 'verdict', 'reject', 'why', 'Refused the task'); end if;
  if p_knockout then return jsonb_build_object('passed', passed, 'verdict', 'reject', 'why', 'Knockout'); end if;
  if p_total = 0 or answered < p_total then return jsonb_build_object('passed', passed, 'verdict', null); end if;
  return jsonb_build_object('passed', passed, 'verdict',
    case when passed >= greatest(p_total - 1, 1) then 'proceed' when passed >= greatest(p_total - 2, 1) then 'hold' else 'reject' end);
end;
$$;

-- Career walk: each area = average of the jobs scored / 5; weighted Will 35 · Values 30 · Results 35.
-- Band A ≥ 80, B ≥ 65, else C. Bosses averaging under 6/10 force C; so does the integrity box.
create or replace function private.hiring_walk_score(p_walk jsonb, p_integrity boolean)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  w numeric; va numeric; r numeric; boss numeric; total numeric := null; b text := null;
  na int; nb int; nc int;
begin
  select avg(nullif((j ->> 'will')::numeric, 0)), avg(nullif((j ->> 'values')::numeric, 0)),
         avg(nullif((j ->> 'results')::numeric, 0)), avg(nullif((j ->> 'boss')::numeric, 0)),
         count(*) filter (where j ->> 'role' = 'A'), count(*) filter (where j ->> 'role' = 'B'),
         count(*) filter (where j ->> 'role' = 'C')
    into w, va, r, boss, na, nb, nc
  from jsonb_array_elements(coalesce(p_walk, '[]'::jsonb)) j;
  w := w / 5 * 100; va := va / 5 * 100; r := r / 5 * 100;
  if w is not null or va is not null or r is not null then
    total := round(0.35 * coalesce(w, 0) + 0.30 * coalesce(va, 0) + 0.35 * coalesce(r, 0), 1);
    b := case when total >= 80 then 'A' when total >= 65 then 'B' else 'C' end;
    if boss is not null and boss < 6 then b := 'C'; end if;
  end if;
  if p_integrity then b := 'C'; end if;
  return jsonb_build_object('will', round(w, 1), 'values', round(va, 1), 'results', round(r, 1), 'weighted', total,
    'band', b, 'a', na, 'b', nb, 'c', nc, 'boss', round(boss, 1));
end;
$$;

-- Save round 2 as it goes. p_finish locks the decision: hold / reject move the application;
-- offer keeps it at round 2 until the owner sends the offer.
create or replace function private.hiring_save_l2(p_app uuid, p jsonb, p_finish boolean, p_decision text)
returns public.hiring_l2 language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  app record;
  ngroups int;
  tv jsonb;
  ws jsonb;
  row public.hiring_l2;
  consent text := nullif(p ->> 'task_consent', '');
  sent timestamptz := nullif(p ->> 'task_sent_at', '')::timestamptz;
begin
  if not private.hiring_can_l2() then raise exception 'Only the owner or a round 2 interviewer can do this'; end if;
  select a.id, a.stage, a.position_id, a.profile, pos.l2_kind, pos.l2_groups into app
  from public.hiring_applications a join public.hiring_positions pos on pos.id = a.position_id
  where a.id = p_app for update of a;
  if app.id is null then raise exception 'Application not found'; end if;
  if exists (select 1 from public.hiring_l2 where application_id = p_app and status = 'done') then
    raise exception 'Round 2 is already finished';
  end if;
  if consent is not null and consent not in ('yes', 'no') then raise exception 'Unknown consent answer'; end if;
  if jsonb_typeof(coalesce(p -> 'task_groups', '[]'::jsonb)) <> 'array' or jsonb_typeof(coalesce(p -> 'walk', '[]'::jsonb)) <> 'array' then
    raise exception 'Bad round 2 data';
  end if;
  if jsonb_array_length(coalesce(p -> 'walk', '[]'::jsonb)) > 15 then raise exception 'At most 15 jobs in the career walk'; end if;

  ngroups := jsonb_array_length(app.l2_groups);
  tv := private.hiring_task_verdict(p -> 'task_groups', ngroups, coalesce((p ->> 'task_knockout')::boolean, false), consent);
  ws := private.hiring_walk_score(p -> 'walk', coalesce((p ->> 'integrity_ko')::boolean, false));

  insert into public.hiring_l2 as l (
    application_id, interviewer_id, task_kind, task_consent, task_sent_at, task_due_at, task_received_at,
    task_groups, task_knockout, task_passed, task_verdict, task_notes, walk_mode, walk,
    will_pct, values_pct, results_pct, weighted, a_roles, b_roles, c_roles, avg_boss, integrity_ko, band,
    strengths, concerns, recommendation)
  values (
    p_app, me, app.l2_kind, consent, sent, case when sent is null then null else sent + interval '24 hours' end,
    nullif(p ->> 'task_received_at', '')::timestamptz,
    coalesce(p -> 'task_groups', '[]'::jsonb), coalesce((p ->> 'task_knockout')::boolean, false),
    (tv ->> 'passed')::int, tv ->> 'verdict', left(coalesce(p ->> 'task_notes', ''), 4000),
    coalesce(nullif(p ->> 'walk_mode', ''), app.profile), coalesce(p -> 'walk', '[]'::jsonb),
    (ws ->> 'will')::numeric, (ws ->> 'values')::numeric, (ws ->> 'results')::numeric, (ws ->> 'weighted')::numeric,
    (ws ->> 'a')::int, (ws ->> 'b')::int, (ws ->> 'c')::int, (ws ->> 'boss')::numeric,
    coalesce((p ->> 'integrity_ko')::boolean, false), ws ->> 'band',
    left(coalesce(p ->> 'strengths', ''), 4000), left(coalesce(p ->> 'concerns', ''), 4000), left(coalesce(p ->> 'recommendation', ''), 4000))
  on conflict (application_id) do update set
    interviewer_id = coalesce(l.interviewer_id, me),
    task_consent = excluded.task_consent,
    task_sent_at = excluded.task_sent_at,
    task_due_at = excluded.task_due_at,
    task_received_at = excluded.task_received_at,
    task_groups = excluded.task_groups, task_knockout = excluded.task_knockout,
    task_passed = excluded.task_passed, task_verdict = excluded.task_verdict, task_notes = excluded.task_notes,
    walk_mode = excluded.walk_mode, walk = excluded.walk,
    will_pct = excluded.will_pct, values_pct = excluded.values_pct, results_pct = excluded.results_pct,
    weighted = excluded.weighted, a_roles = excluded.a_roles, b_roles = excluded.b_roles, c_roles = excluded.c_roles,
    avg_boss = excluded.avg_boss, integrity_ko = excluded.integrity_ko, band = excluded.band,
    strengths = excluded.strengths, concerns = excluded.concerns, recommendation = excluded.recommendation
  returning * into row;

  if p_finish then
    if p_decision not in ('offer', 'hold', 'reject') then raise exception 'Choose offer, hold or not selected'; end if;
    if p_decision = 'offer' and (row.task_verdict = 'reject' or row.integrity_ko) then
      raise exception 'The scores rule out an offer. Choose hold or not selected.';
    end if;
    update public.hiring_l2 set status = 'done', decision = p_decision, finished_at = now() where id = row.id returning * into row;
    insert into public.hiring_events (application_id, kind, detail, by_id)
    values (p_app, 'l2_done', 'Round 2' || coalesce(' · task ' || row.task_passed || '/' || ngroups, '')
      || coalesce(' · career walk ' || row.weighted || '% band ' || row.band, '') || ' · ' || p_decision, me);
    if p_decision in ('hold', 'reject') then
      update public.hiring_applications set stage = case p_decision when 'hold' then 'hold' else 'rejected' end where id = p_app;
      insert into public.hiring_events (application_id, kind, detail, by_id)
      values (p_app, 'stage', app.stage || ' → ' || case p_decision when 'hold' then 'hold' else 'rejected' end || ' · after round 2', me);
    end if;
  elsif app.stage not in ('l2', 'offer') then
    update public.hiring_applications set stage = 'l2' where id = p_app;
    insert into public.hiring_events (application_id, kind, detail, by_id) values (p_app, 'stage', app.stage || ' → l2 · Round 2 started', me);
  end if;
  return row;
end;
$$;

-- ───────── The offer (owner only: it holds the pay) ─────────
create sequence public.hiring_offer_no;

create table public.hiring_offers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.hiring_applications (id) on delete cascade,
  ref_no text not null unique,
  designation text not null check (length(btrim(designation)) between 2 and 120),
  department text not null default '' check (length(department) <= 120),
  reports_to text not null default '' check (length(reports_to) <= 120),
  location text not null default '' check (length(location) <= 300),
  working_days text not null default '' check (length(working_days) <= 120),
  working_hours text not null default '' check (length(working_hours) <= 120),
  monthly_salary int not null check (monthly_salary between 1000 and 1000000),
  incentive text not null default '' check (length(incentive) <= 500),
  joining_date date not null,
  accept_by date,
  probation_days int not null default 90 check (probation_days between 0 and 365),
  probation_notice_days int not null default 7 check (probation_notice_days between 0 and 90),
  notice_days int not null default 30 check (notice_days between 0 and 180),
  duties jsonb not null default '[]'::jsonb check (jsonb_typeof(duties) = 'array'),
  signatory_name text not null default '' check (length(signatory_name) <= 120),
  signatory_title text not null default 'Proprietor' check (length(signatory_title) <= 120),
  candidate_address text not null default '' check (length(candidate_address) <= 400),
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined')),
  sent_at timestamptz,
  answered_at timestamptz,
  decline_reason text not null default '' check (length(decline_reason) <= 500),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger hiring_offers_touch before update on public.hiring_offers for each row execute function public.touch_updated_at();
alter table public.hiring_offers enable row level security;
create policy "owner reads offers" on public.hiring_offers for select to authenticated using (private.is_owner());
-- Writes go through the functions below.

create or replace function private.hiring_save_offer(p_app uuid, p jsonb)
returns public.hiring_offers language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  app record;
  row public.hiring_offers;
  fy text := case when extract(month from now() at time zone 'Asia/Kolkata') >= 4
    then to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || to_char((now() at time zone 'Asia/Kolkata') + interval '1 year', 'YY')
    else to_char((now() at time zone 'Asia/Kolkata') - interval '1 year', 'YYYY') || '-' || to_char(now() at time zone 'Asia/Kolkata', 'YY') end;
begin
  if not private.is_owner() then raise exception 'Only the owner can make an offer'; end if;
  select id, stage into app from public.hiring_applications where id = p_app for update;
  if app.id is null then raise exception 'Application not found'; end if;
  if app.stage in ('hired', 'rejected') then raise exception 'This application is closed'; end if;
  if jsonb_typeof(coalesce(p -> 'duties', '[]'::jsonb)) <> 'array' then raise exception 'Bad duties list'; end if;
  if exists (select 1 from public.hiring_offers where application_id = p_app and status in ('accepted', 'declined')) then
    raise exception 'The candidate has already answered this offer';
  end if;

  insert into public.hiring_offers as o (application_id, ref_no, designation, department, reports_to, location,
    working_days, working_hours, monthly_salary, incentive, joining_date, accept_by, probation_days,
    probation_notice_days, notice_days, duties, signatory_name, signatory_title, candidate_address)
  values (p_app, 'APT/HR/' || fy || '/' || lpad(nextval('public.hiring_offer_no')::text, 3, '0'),
    btrim(p ->> 'designation'), coalesce(p ->> 'department', ''), coalesce(p ->> 'reports_to', ''), coalesce(p ->> 'location', ''),
    coalesce(p ->> 'working_days', ''), coalesce(p ->> 'working_hours', ''), (p ->> 'monthly_salary')::int,
    coalesce(p ->> 'incentive', ''), (p ->> 'joining_date')::date, nullif(p ->> 'accept_by', '')::date,
    coalesce((p ->> 'probation_days')::int, 90), coalesce((p ->> 'probation_notice_days')::int, 7),
    coalesce((p ->> 'notice_days')::int, 30), coalesce(p -> 'duties', '[]'::jsonb),
    coalesce(p ->> 'signatory_name', ''), coalesce(nullif(p ->> 'signatory_title', ''), 'Proprietor'),
    coalesce(p ->> 'candidate_address', ''))
  on conflict (application_id) do update set
    designation = excluded.designation, department = excluded.department, reports_to = excluded.reports_to,
    location = excluded.location, working_days = excluded.working_days, working_hours = excluded.working_hours,
    monthly_salary = excluded.monthly_salary, incentive = excluded.incentive, joining_date = excluded.joining_date,
    accept_by = excluded.accept_by, probation_days = excluded.probation_days,
    probation_notice_days = excluded.probation_notice_days, notice_days = excluded.notice_days,
    duties = excluded.duties, signatory_name = excluded.signatory_name, signatory_title = excluded.signatory_title,
    candidate_address = excluded.candidate_address
  returning * into row;
  -- The sequence moves on every save; only the first number is kept (ref_no is not updated above).
  return row;
end;
$$;

-- Mark the offer sent / accepted / declined, keeping the pipeline and timeline in step.
create or replace function private.hiring_offer_status(p_app uuid, p_status text, p_reason text)
returns public.hiring_offers language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  row public.hiring_offers;
  old_stage text;
begin
  if not private.is_owner() then raise exception 'Only the owner can change the offer'; end if;
  select * into row from public.hiring_offers where application_id = p_app for update;
  if row.id is null then raise exception 'Save the offer first'; end if;
  select stage into old_stage from public.hiring_applications where id = p_app for update;
  if old_stage = 'hired' then raise exception 'Already hired'; end if;

  if p_status = 'sent' then
    if row.status in ('accepted', 'declined') then raise exception 'The candidate has already answered'; end if;
    update public.hiring_offers set status = 'sent', sent_at = coalesce(sent_at, now()) where id = row.id returning * into row;
    if old_stage <> 'offer' then
      update public.hiring_applications set stage = 'offer' where id = p_app;
    end if;
    insert into public.hiring_events (application_id, kind, detail, by_id)
    values (p_app, 'offer', 'Offer ' || row.ref_no || ' sent · joining ' || to_char(row.joining_date, 'DD Mon YYYY'), me);
  elsif p_status = 'accepted' then
    if row.status <> 'sent' then raise exception 'Send the offer first'; end if;
    update public.hiring_offers set status = 'accepted', answered_at = now() where id = row.id returning * into row;
    insert into public.hiring_events (application_id, kind, detail, by_id)
    values (p_app, 'offer', 'Offer accepted · joining ' || to_char(row.joining_date, 'DD Mon YYYY'), me);
  elsif p_status = 'declined' then
    if row.status <> 'sent' then raise exception 'Send the offer first'; end if;
    update public.hiring_offers set status = 'declined', answered_at = now(), decline_reason = left(coalesce(btrim(p_reason), ''), 500)
    where id = row.id returning * into row;
    update public.hiring_applications set stage = 'pool' where id = p_app;
    insert into public.hiring_events (application_id, kind, detail, by_id)
    values (p_app, 'offer', 'Offer declined' || coalesce(' · ' || nullif(btrim(p_reason), ''), '') || ' · kept in the talent pool', me);
  else
    raise exception 'Unknown offer status';
  end if;
  return row;
end;
$$;

-- ───────── Joining ─────────
alter table public.hiring_applications
  add column hired_user_id uuid references public.profiles (id) on delete set null,
  add column joined_on date;

-- "Day 1", "Day 2–3", "Week 1", "Week 2–4" → the day that step is due.
create or replace function private.hiring_due_from(p_start date, p_label text)
returns date language sql immutable set search_path = '' as $$
  select case
    when p_label ~* '^\s*week' then p_start + (coalesce((regexp_match(p_label, '(\d+)\D*$'))[1]::int, 1) * 7 - 1)
    when p_label ~* '^\s*day' then p_start + (coalesce((regexp_match(p_label, '(\d+)\D*$'))[1]::int, 1) - 1)
    else p_start + 6 end
$$;

-- Owner: link the hired person's Control Centre login, start their Academy path and
-- turn the position's first-weeks plan into tasks. The login itself is made by the team function.
create or replace function private.hiring_complete_hire(p_app uuid, p_user uuid, p_start date, p_path uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  app record;
  step jsonb;
  ntasks int := 0;
  path_title text;
begin
  if not private.is_owner() then raise exception 'Only the owner can mark someone hired'; end if;
  select a.id, a.stage, a.position_id, pos.title, pos.onboarding into app
  from public.hiring_applications a join public.hiring_positions pos on pos.id = a.position_id
  where a.id = p_app for update of a;
  if app.id is null then raise exception 'Application not found'; end if;
  if app.stage = 'hired' then raise exception 'Already hired'; end if;
  if not exists (select 1 from public.hiring_offers where application_id = p_app and status = 'accepted') then
    raise exception 'Record the accepted offer first';
  end if;
  if not exists (select 1 from public.profiles where id = p_user and active) then raise exception 'Choose an active team login'; end if;
  if p_start is null then raise exception 'Choose the joining date'; end if;

  update public.hiring_applications set stage = 'hired', hired_user_id = p_user, joined_on = p_start where id = p_app;

  if p_path is not null then
    select title into path_title from public.academy_paths where id = p_path;
    if path_title is null then raise exception 'Academy path not found'; end if;
    insert into public.academy_assignments (path_id, person_id, start_date, assigned_by)
    values (p_path, p_user, p_start, me)
    on conflict (path_id, person_id) do update set start_date = excluded.start_date;
  end if;

  for step in select value from jsonb_array_elements(coalesce(app.onboarding, '[]'::jsonb)) loop
    if length(btrim(coalesce(step ->> 'what', ''))) > 0 then
      insert into public.tasks (title, detail, assigned_to, due_date, created_by)
      values (left(coalesce(nullif(btrim(step ->> 'day'), '') || ': ', '') || btrim(step ->> 'what'), 200),
              'First weeks as ' || app.title, p_user, private.hiring_due_from(p_start, coalesce(step ->> 'day', '')), me);
      ntasks := ntasks + 1;
    end if;
  end loop;

  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (p_app, 'stage', app.stage || ' → hired · joins ' || to_char(p_start, 'DD Mon YYYY')
    || coalesce(' · Academy: ' || path_title, '') || ' · ' || ntasks || ' first-week tasks', me);
  return jsonb_build_object('tasks', ntasks, 'path', path_title);
end;
$$;

-- Marking hired now needs the joining steps above, not a bare stage change.
create or replace function private.hiring_set_stage(p_app uuid, p_stage text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  old text;
begin
  if not private.hiring_member() then raise exception 'Only the hiring team can do this'; end if;
  select stage into old from public.hiring_applications where id = p_app for update;
  if old is null then raise exception 'Application not found'; end if;
  if p_stage = 'hired' then raise exception 'Use the joining steps to mark someone hired'; end if;
  if p_stage = 'offer' and not private.is_owner() then
    raise exception 'Only the owner can make an offer or mark someone hired';
  end if;
  if old = 'hired' then raise exception 'This person is already hired'; end if;
  update public.hiring_applications set stage = p_stage where id = p_app;
  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (p_app, 'stage', old || ' → ' || p_stage || coalesce(' · ' || nullif(btrim(p_note), ''), ''), me);
end;
$$;

-- ───────── Public wrappers ─────────
create or replace function public.hiring_save_l2(p_app uuid, p jsonb, p_finish boolean default false, p_decision text default null)
returns public.hiring_l2 language sql security invoker set search_path = '' as $$ select private.hiring_save_l2(p_app, p, p_finish, p_decision) $$;
create or replace function public.hiring_save_offer(p_app uuid, p jsonb)
returns public.hiring_offers language sql security invoker set search_path = '' as $$ select private.hiring_save_offer(p_app, p) $$;
create or replace function public.hiring_offer_status(p_app uuid, p_status text, p_reason text default null)
returns public.hiring_offers language sql security invoker set search_path = '' as $$ select private.hiring_offer_status(p_app, p_status, p_reason) $$;
create or replace function public.hiring_complete_hire(p_app uuid, p_user uuid, p_start date, p_path uuid default null)
returns jsonb language sql security invoker set search_path = '' as $$ select private.hiring_complete_hire(p_app, p_user, p_start, p_path) $$;
create or replace function public.hiring_can_l2()
returns boolean language sql stable security invoker set search_path = '' as $$ select private.hiring_can_l2() $$;

revoke execute on function
  private.hiring_can_l2(), private.hiring_task_verdict(jsonb, int, boolean, text), private.hiring_walk_score(jsonb, boolean),
  private.hiring_save_l2(uuid, jsonb, boolean, text), private.hiring_save_offer(uuid, jsonb),
  private.hiring_offer_status(uuid, text, text), private.hiring_due_from(date, text),
  private.hiring_complete_hire(uuid, uuid, date, uuid)
from public, anon;
grant execute on function
  private.hiring_can_l2(), private.hiring_task_verdict(jsonb, int, boolean, text), private.hiring_walk_score(jsonb, boolean),
  private.hiring_save_l2(uuid, jsonb, boolean, text), private.hiring_save_offer(uuid, jsonb),
  private.hiring_offer_status(uuid, text, text), private.hiring_due_from(date, text),
  private.hiring_complete_hire(uuid, uuid, date, uuid)
to authenticated;
revoke execute on function
  public.hiring_save_l2(uuid, jsonb, boolean, text), public.hiring_save_offer(uuid, jsonb),
  public.hiring_offer_status(uuid, text, text), public.hiring_complete_hire(uuid, uuid, date, uuid), public.hiring_can_l2()
from public, anon;
grant execute on function
  public.hiring_save_l2(uuid, jsonb, boolean, text), public.hiring_save_offer(uuid, jsonb),
  public.hiring_offer_status(uuid, text, text), public.hiring_complete_hire(uuid, uuid, date, uuid), public.hiring_can_l2()
to authenticated;
revoke all on sequence public.hiring_offer_no from public, anon, authenticated;
