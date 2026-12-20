-- Hiring Phase 1: the hiring desk.
--
-- Positions (each with its own bible), one question bank (universal questions have no position),
-- candidates, their applications, the L1 call scored on WVRS (Will, Values, Results, Skills),
-- and a timeline of everything that happened to an application.
--
-- Privacy: candidate data is seen only by the owner and the people the owner adds as hiring
-- members (interviewers). Nothing is readable with the public key. Only the owner edits
-- positions and questions or manages interviewers.
--
-- The question text that comes from the purchased Hiring Bible kit is loaded into the database
-- separately and is not kept in this (public) repository.

-- ───────── Who may use the hiring desk ─────────
create table public.hiring_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  can_l1 boolean not null default true,
  can_l2 boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.hiring_members enable row level security;

create or replace function private.hiring_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_owner() or (private.is_member() and exists (
    select 1 from public.hiring_members m where m.user_id = (select auth.uid())))
$$;
revoke execute on function private.hiring_member() from public, anon;
grant execute on function private.hiring_member() to authenticated;

create policy "hiring members see the team" on public.hiring_members for select to authenticated
  using (private.hiring_member());
create policy "owner adds interviewers" on public.hiring_members for insert to authenticated
  with check (private.is_owner());
create policy "owner changes interviewers" on public.hiring_members for update to authenticated
  using (private.is_owner()) with check (private.is_owner());
create policy "owner removes interviewers" on public.hiring_members for delete to authenticated
  using (private.is_owner());

-- ───────── Positions (one bible each) ─────────
create table public.hiring_positions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null check (length(btrim(title)) between 2 and 120),
  department text not null default '',
  -- open: hiring now · draft: written, not hiring · closed: not hiring
  status text not null default 'draft' check (status in ('open', 'draft', 'closed')),
  location text not null default 'Kolhapur',
  work_mode text not null default 'On site',
  timings text not null default '',
  experience text not null default '',
  pay_min int check (pay_min >= 0),
  pay_max int check (pay_max >= 0),
  -- Expected pay above this is flagged on the L1 screen.
  pay_flag_above int check (pay_flag_above >= 0),
  incentive text not null default '',
  one_liner text not null default '',
  about text not null default '',
  -- Lists of plain strings.
  jd jsonb not null default '[]'::jsonb check (jsonb_typeof(jd) = 'array'),
  requirements jsonb not null default '[]'::jsonb check (jsonb_typeof(requirements) = 'array'),
  hard_filters jsonb not null default '[]'::jsonb check (jsonb_typeof(hard_filters) = 'array'),
  sourcing jsonb not null default '[]'::jsonb check (jsonb_typeof(sourcing) = 'array'),
  green_flags jsonb not null default '[]'::jsonb check (jsonb_typeof(green_flags) = 'array'),
  red_flags jsonb not null default '[]'::jsonb check (jsonb_typeof(red_flags) = 'array'),
  -- The L2 practical: a role play, a written task or a hands-on task.
  l2_kind text not null default 'roleplay' check (l2_kind in ('roleplay', 'written', 'practical')),
  l2_brief text not null default '',
  -- [{ title, checks: [string], knockout?: string }]
  l2_groups jsonb not null default '[]'::jsonb check (jsonb_typeof(l2_groups) = 'array'),
  -- [{ day, what }]
  onboarding jsonb not null default '[]'::jsonb check (jsonb_typeof(onboarding) = 'array'),
  academy_path_id uuid references public.academy_paths (id) on delete set null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pay_max is null or pay_min is null or pay_max >= pay_min)
);
create trigger hiring_positions_touch before update on public.hiring_positions for each row execute function public.touch_updated_at();
alter table public.hiring_positions enable row level security;

create policy "hiring members read positions" on public.hiring_positions for select to authenticated
  using (private.hiring_member());
create policy "owner adds positions" on public.hiring_positions for insert to authenticated
  with check (private.is_owner());
create policy "owner edits positions" on public.hiring_positions for update to authenticated
  using (private.is_owner()) with check (private.is_owner());
create policy "owner removes positions" on public.hiring_positions for delete to authenticated
  using (private.is_owner());

-- ───────── Question bank ─────────
-- A question with no position is universal: it is asked for every position.
create table public.hiring_questions (
  id uuid primary key default gen_random_uuid(),
  position_id uuid references public.hiring_positions (id) on delete cascade,
  code text not null check (code ~ '^[A-Z][A-Z0-9]{0,5}$'),
  area text not null check (area in ('will', 'values', 'results', 'skills')),
  title text not null check (length(btrim(title)) between 2 and 120),
  prompt text not null check (length(btrim(prompt)) between 5 and 2000),
  why text not null default '',
  ideal jsonb not null default '[]'::jsonb check (jsonb_typeof(ideal) = 'array'),
  red_flags jsonb not null default '[]'::jsonb check (jsonb_typeof(red_flags) = 'array'),
  seconds int not null default 60 check (seconds between 15 and 900),
  -- none · score_one: a score of 1 rejects · checkbox: ticking the box rejects
  knockout text not null default 'none' check (knockout in ('none', 'score_one', 'checkbox')),
  knockout_label text not null default '',
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (knockout <> 'checkbox' or length(btrim(knockout_label)) > 0)
);
create unique index hiring_questions_code_idx on public.hiring_questions (coalesce(position_id, '00000000-0000-0000-0000-000000000000'::uuid), code);
create trigger hiring_questions_touch before update on public.hiring_questions for each row execute function public.touch_updated_at();
alter table public.hiring_questions enable row level security;

create policy "hiring members read questions" on public.hiring_questions for select to authenticated
  using (private.hiring_member());
create policy "owner adds questions" on public.hiring_questions for insert to authenticated
  with check (private.is_owner());
create policy "owner edits questions" on public.hiring_questions for update to authenticated
  using (private.is_owner()) with check (private.is_owner());
create policy "owner removes questions" on public.hiring_questions for delete to authenticated
  using (private.is_owner());

-- ───────── Candidates and applications ─────────
create table public.hiring_candidates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  -- 10-digit Indian mobile, no +91.
  phone text not null unique check (phone ~ '^[6-9][0-9]{9}$'),
  email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  city text not null default '',
  -- walk-in, referral, naukri, indeed, apna, whatsapp, careers page, other
  source text not null default 'other',
  notes text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger hiring_candidates_touch before update on public.hiring_candidates for each row execute function public.touch_updated_at();
alter table public.hiring_candidates enable row level security;

create policy "hiring members read candidates" on public.hiring_candidates for select to authenticated
  using (private.hiring_member());
create policy "hiring members edit candidates" on public.hiring_candidates for update to authenticated
  using (private.hiring_member()) with check (private.hiring_member());
-- Adding goes through hiring_add_candidate (one step for candidate + application + timeline).

create table public.hiring_applications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.hiring_candidates (id) on delete cascade,
  position_id uuid not null references public.hiring_positions (id) on delete restrict,
  -- new → values → l1 → l2 → offer → hired; or hold / pool / rejected at any point
  stage text not null default 'new' check (stage in ('new', 'values', 'l1', 'l2', 'offer', 'hired', 'hold', 'pool', 'rejected')),
  -- Decides the WVRS weights.
  profile text not null default 'experienced' check (profile in ('experienced', 'fresher')),
  current_ctc int check (current_ctc >= 0),
  expected_ctc int check (expected_ctc >= 0),
  notice_days int check (notice_days between 0 and 365),
  assigned_to uuid references public.profiles (id) on delete set null,
  next_action_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (candidate_id, position_id)
);
create index hiring_applications_stage_idx on public.hiring_applications (stage, updated_at desc);
create trigger hiring_applications_touch before update on public.hiring_applications for each row execute function public.touch_updated_at();
alter table public.hiring_applications enable row level security;

create policy "hiring members read applications" on public.hiring_applications for select to authenticated
  using (private.hiring_member());
-- Changes go through the functions below so the timeline stays complete.

-- ───────── The L1 call ─────────
create table public.hiring_l1 (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.hiring_applications (id) on delete cascade,
  interviewer_id uuid references public.profiles (id) on delete set null,
  -- { question_id: 1..5 }
  scores jsonb not null default '{}'::jsonb check (jsonb_typeof(scores) = 'object'),
  -- { question_id: "what they said" }
  notes jsonb not null default '{}'::jsonb check (jsonb_typeof(notes) = 'object'),
  -- [question_id] whose knockout box was ticked
  knockouts jsonb not null default '[]'::jsonb check (jsonb_typeof(knockouts) = 'array'),
  summary text not null default '',
  will_pct numeric(5, 1),
  values_pct numeric(5, 1),
  results_pct numeric(5, 1),
  skills_pct numeric(5, 1),
  weighted numeric(5, 1),
  band text check (band in ('A', 'B', 'C')),
  gate_reasons text[] not null default '{}',
  -- What the scores suggest, and what the interviewer decided.
  suggested text check (suggested in ('proceed', 'hold', 'reject')),
  decision text check (decision in ('proceed', 'hold', 'reject')),
  status text not null default 'draft' check (status in ('draft', 'done')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
create trigger hiring_l1_touch before update on public.hiring_l1 for each row execute function public.touch_updated_at();
alter table public.hiring_l1 enable row level security;

create policy "hiring members read l1" on public.hiring_l1 for select to authenticated
  using (private.hiring_member());

-- ───────── Timeline ─────────
create table public.hiring_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.hiring_applications (id) on delete cascade,
  -- added, stage, l1_saved, l1_done, note, message
  kind text not null,
  detail text not null default '',
  by_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now()
);
create index hiring_events_app_idx on public.hiring_events (application_id, at desc);
alter table public.hiring_events enable row level security;

create policy "hiring members read the timeline" on public.hiring_events for select to authenticated
  using (private.hiring_member());

-- ───────── Scoring (WVRS) ─────────
-- Each area's percent = its scores / (questions scored × 5). The weighted total uses the
-- profile's weights over the areas that have scores. Band A ≥ 80, B 65–79, C below 65.
-- Gates reject whatever the total: Will < 50%, Values < 50%, a knockout question scored 1,
-- or a knockout box ticked.
create or replace function private.hiring_score(p_position uuid, p_profile text, p_scores jsonb, p_knockouts jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  w jsonb := case when p_profile = 'fresher'
    then '{"will": 0.35, "values": 0.25, "results": 0.25, "skills": 0.15}'::jsonb
    else '{"will": 0.30, "values": 0.25, "results": 0.25, "skills": 0.20}'::jsonb end;
  pct jsonb := '{}'::jsonb;
  a text;
  total numeric := 0;
  wsum numeric := 0;
  weighted numeric;
  band text;
  gates text[] := '{}';
  suggested text;
  answered int;
  asked int;
  q record;
begin
  for a in select unnest(array['will', 'values', 'results', 'skills']) loop
    select count(*), sum((p_scores ->> q2.id::text)::int)
      into answered, total
      from public.hiring_questions q2
      where q2.active and q2.area = a and (q2.position_id is null or q2.position_id = p_position)
        and (p_scores ->> q2.id::text) ~ '^[1-5]$';
    if answered > 0 then
      pct := pct || jsonb_build_object(a, round(total * 100.0 / (answered * 5), 1));
    end if;
  end loop;

  total := 0;
  for a in select jsonb_object_keys(pct) loop
    total := total + (pct ->> a)::numeric * (w ->> a)::numeric;
    wsum := wsum + (w ->> a)::numeric;
  end loop;
  weighted := case when wsum > 0 then round(total / wsum, 1) end;
  band := case when weighted is null then null when weighted >= 80 then 'A' when weighted >= 65 then 'B' else 'C' end;

  if (pct ->> 'will')::numeric < 50 then gates := gates || 'Will below 50%'; end if;
  if (pct ->> 'values')::numeric < 50 then gates := gates || 'Values below 50%'; end if;
  for q in
    select q3.id, q3.code, q3.title, q3.knockout, q3.knockout_label from public.hiring_questions q3
    where q3.active and q3.knockout <> 'none' and (q3.position_id is null or q3.position_id = p_position)
    order by q3.sort, q3.code
  loop
    if q.knockout = 'score_one' and (p_scores ->> q.id::text) = '1' then
      gates := gates || (q.code || ' ' || q.title || ' scored 1');
    elsif q.knockout = 'checkbox' and p_knockouts ? q.id::text then
      gates := gates || (q.code || ': ' || q.knockout_label);
    end if;
  end loop;

  suggested := case when cardinality(gates) > 0 then 'reject'
    when band = 'A' then 'proceed' when band = 'B' then 'hold' when band = 'C' then 'reject' end;

  select count(*) into asked from public.hiring_questions q4
    where q4.active and (q4.position_id is null or q4.position_id = p_position);
  select count(*) into answered from public.hiring_questions q5
    where q5.active and (q5.position_id is null or q5.position_id = p_position)
      and (p_scores ->> q5.id::text) ~ '^[1-5]$';

  return jsonb_build_object(
    'will', pct -> 'will', 'values', pct -> 'values', 'results', pct -> 'results', 'skills', pct -> 'skills',
    'weighted', weighted, 'band', band, 'gates', to_jsonb(gates), 'suggested', suggested,
    'asked', asked, 'answered', answered);
end;
$$;

-- ───────── Actions ─────────
create or replace function private.hiring_phone(p text)
returns text language sql immutable set search_path = '' as $$
  select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10)
$$;

-- Add a candidate for a position. An existing phone number reuses the same candidate.
create or replace function private.hiring_add_candidate(
  p_name text, p_phone text, p_position uuid, p_email text, p_city text, p_source text,
  p_profile text, p_current_ctc int, p_expected_ctc int, p_notice_days int, p_notes text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  ph text := private.hiring_phone(p_phone);
  cand uuid;
  app uuid;
begin
  if not private.hiring_member() then raise exception 'Only the hiring team can add candidates'; end if;
  if ph !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a 10-digit mobile number'; end if;
  if not exists (select 1 from public.hiring_positions where id = p_position) then raise exception 'Pick a position'; end if;

  insert into public.hiring_candidates (name, phone, email, city, source, notes, created_by)
  values (btrim(p_name), ph, nullif(btrim(coalesce(p_email, '')), ''), coalesce(btrim(p_city), ''),
          coalesce(nullif(btrim(p_source), ''), 'other'), coalesce(btrim(p_notes), ''), me)
  on conflict (phone) do update set
    name = excluded.name,
    email = coalesce(excluded.email, public.hiring_candidates.email),
    city = case when excluded.city <> '' then excluded.city else public.hiring_candidates.city end
  returning id into cand;

  if exists (select 1 from public.hiring_applications where candidate_id = cand and position_id = p_position) then
    raise exception 'This person has already applied for this position';
  end if;

  insert into public.hiring_applications (candidate_id, position_id, profile, current_ctc, expected_ctc, notice_days, assigned_to, created_by)
  values (cand, p_position, coalesce(p_profile, 'experienced'), p_current_ctc, p_expected_ctc, p_notice_days, me, me)
  returning id into app;

  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (app, 'added', 'Added from ' || coalesce(nullif(btrim(p_source), ''), 'other'), me);
  return app;
end;
$$;

-- Move an application to a stage, with an optional note on the timeline.
create or replace function private.hiring_set_stage(p_app uuid, p_stage text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  old text;
begin
  if not private.hiring_member() then raise exception 'Only the hiring team can do this'; end if;
  select stage into old from public.hiring_applications where id = p_app for update;
  if old is null then raise exception 'Application not found'; end if;
  if p_stage in ('offer', 'hired') and not private.is_owner() then
    raise exception 'Only the owner can make an offer or mark someone hired';
  end if;
  update public.hiring_applications set stage = p_stage where id = p_app;
  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (p_app, 'stage', old || ' → ' || p_stage || coalesce(' · ' || nullif(btrim(p_note), ''), ''), me);
end;
$$;

create or replace function private.hiring_add_note(p_app uuid, p_kind text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.hiring_member() then raise exception 'Only the hiring team can do this'; end if;
  if p_kind not in ('note', 'message') then raise exception 'Unknown note kind'; end if;
  if length(btrim(coalesce(p_note, ''))) = 0 then raise exception 'Write the note first'; end if;
  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (p_app, p_kind, btrim(p_note), (select auth.uid()));
end;
$$;

-- Save the L1 call as it goes; p_finish locks the decision and moves the application on.
create or replace function private.hiring_save_l1(
  p_app uuid, p_scores jsonb, p_notes jsonb, p_knockouts jsonb, p_summary text,
  p_finish boolean, p_decision text, p_profile text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  app record;
  res jsonb;
  done_already boolean;
  next_stage text;
begin
  if not (private.is_owner() or exists (select 1 from public.hiring_members m where m.user_id = me and m.can_l1)) then
    raise exception 'Only an L1 interviewer can score this call';
  end if;
  select a.id, a.position_id, a.profile, a.stage into app from public.hiring_applications a where a.id = p_app for update;
  if app.id is null then raise exception 'Application not found'; end if;
  select status = 'done' into done_already from public.hiring_l1 where application_id = p_app;
  if coalesce(done_already, false) and not private.is_owner() then
    raise exception 'This call is already finished';
  end if;

  if p_profile in ('experienced', 'fresher') and p_profile <> app.profile then
    update public.hiring_applications set profile = p_profile where id = p_app;
    app.profile := p_profile;
  end if;

  res := private.hiring_score(app.position_id, app.profile, coalesce(p_scores, '{}'), coalesce(p_knockouts, '[]'));

  if p_finish then
    if (res ->> 'answered')::int < (res ->> 'asked')::int then
      raise exception 'Score every question before finishing (% of % done)', res ->> 'answered', res ->> 'asked';
    end if;
    if p_decision not in ('proceed', 'hold', 'reject') then raise exception 'Choose proceed, hold or reject'; end if;
    if p_decision = 'proceed' and jsonb_array_length(res -> 'gates') > 0 then
      raise exception 'A knockout was hit, so this candidate cannot go forward';
    end if;
  end if;

  insert into public.hiring_l1 as l (application_id, interviewer_id, scores, notes, knockouts, summary,
    will_pct, values_pct, results_pct, skills_pct, weighted, band, gate_reasons, suggested, decision, status, finished_at)
  values (p_app, me, coalesce(p_scores, '{}'), coalesce(p_notes, '{}'), coalesce(p_knockouts, '[]'), coalesce(p_summary, ''),
    (res ->> 'will')::numeric, (res ->> 'values')::numeric, (res ->> 'results')::numeric, (res ->> 'skills')::numeric,
    (res ->> 'weighted')::numeric, res ->> 'band',
    array(select jsonb_array_elements_text(res -> 'gates')), res ->> 'suggested',
    case when p_finish then p_decision end, case when p_finish then 'done' else 'draft' end,
    case when p_finish then now() end)
  on conflict (application_id) do update set
    interviewer_id = coalesce(l.interviewer_id, excluded.interviewer_id),
    scores = excluded.scores, notes = excluded.notes, knockouts = excluded.knockouts, summary = excluded.summary,
    will_pct = excluded.will_pct, values_pct = excluded.values_pct, results_pct = excluded.results_pct,
    skills_pct = excluded.skills_pct, weighted = excluded.weighted, band = excluded.band,
    gate_reasons = excluded.gate_reasons, suggested = excluded.suggested,
    decision = case when p_finish then excluded.decision else l.decision end,
    status = case when p_finish then 'done' else l.status end,
    finished_at = case when p_finish then now() else l.finished_at end;

  if p_finish then
    next_stage := case p_decision when 'proceed' then 'l2' when 'hold' then 'hold' else 'rejected' end;
    update public.hiring_applications set stage = next_stage where id = p_app;
    insert into public.hiring_events (application_id, kind, detail, by_id)
    values (p_app, 'l1_done',
      'L1 ' || coalesce(res ->> 'weighted', '—') || '% · band ' || coalesce(res ->> 'band', '—') || ' · ' || p_decision
        || case when jsonb_array_length(res -> 'gates') > 0 then ' · knockout: ' || (select string_agg(g, '; ') from jsonb_array_elements_text(res -> 'gates') g) else '' end,
      me);
  elsif app.stage in ('new', 'values') then
    update public.hiring_applications set stage = 'l1' where id = p_app;
    insert into public.hiring_events (application_id, kind, detail, by_id) values (p_app, 'stage', app.stage || ' → l1 · L1 call started', me);
  end if;

  return res;
end;
$$;

-- ───────── Public wrappers ─────────
create or replace function public.hiring_score(p_position uuid, p_profile text, p_scores jsonb, p_knockouts jsonb)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when private.hiring_member() then private.hiring_score(p_position, p_profile, p_scores, p_knockouts) end
$$;
create or replace function public.hiring_add_candidate(
  p_name text, p_phone text, p_position uuid, p_email text default null, p_city text default null, p_source text default null,
  p_profile text default 'experienced', p_current_ctc int default null, p_expected_ctc int default null,
  p_notice_days int default null, p_notes text default null)
returns uuid language sql security invoker set search_path = '' as $$
  select private.hiring_add_candidate(p_name, p_phone, p_position, p_email, p_city, p_source, p_profile, p_current_ctc, p_expected_ctc, p_notice_days, p_notes)
$$;
create or replace function public.hiring_set_stage(p_app uuid, p_stage text, p_note text default null)
returns void language sql security invoker set search_path = '' as $$ select private.hiring_set_stage(p_app, p_stage, p_note) $$;
create or replace function public.hiring_add_note(p_app uuid, p_note text, p_kind text default 'note')
returns void language sql security invoker set search_path = '' as $$ select private.hiring_add_note(p_app, p_kind, p_note) $$;
create or replace function public.hiring_save_l1(
  p_app uuid, p_scores jsonb, p_notes jsonb default '{}', p_knockouts jsonb default '[]', p_summary text default '',
  p_finish boolean default false, p_decision text default null, p_profile text default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.hiring_save_l1(p_app, p_scores, p_notes, p_knockouts, p_summary, p_finish, p_decision, p_profile)
$$;
create or replace function public.hiring_am_member()
returns boolean language sql stable security invoker set search_path = '' as $$ select private.hiring_member() $$;

revoke execute on function
  private.hiring_score(uuid, text, jsonb, jsonb), private.hiring_phone(text),
  private.hiring_add_candidate(text, text, uuid, text, text, text, text, int, int, int, text),
  private.hiring_set_stage(uuid, text, text), private.hiring_add_note(uuid, text, text),
  private.hiring_save_l1(uuid, jsonb, jsonb, jsonb, text, boolean, text, text)
from public, anon;
grant execute on function
  private.hiring_score(uuid, text, jsonb, jsonb), private.hiring_phone(text),
  private.hiring_add_candidate(text, text, uuid, text, text, text, text, int, int, int, text),
  private.hiring_set_stage(uuid, text, text), private.hiring_add_note(uuid, text, text),
  private.hiring_save_l1(uuid, jsonb, jsonb, jsonb, text, boolean, text, text)
to authenticated;

revoke execute on function
  public.hiring_score(uuid, text, jsonb, jsonb),
  public.hiring_add_candidate(text, text, uuid, text, text, text, text, int, int, int, text),
  public.hiring_set_stage(uuid, text, text), public.hiring_add_note(uuid, text, text),
  public.hiring_save_l1(uuid, jsonb, jsonb, jsonb, text, boolean, text, text), public.hiring_am_member()
from public, anon;
grant execute on function
  public.hiring_score(uuid, text, jsonb, jsonb),
  public.hiring_add_candidate(text, text, uuid, text, text, text, text, int, int, int, text),
  public.hiring_set_stage(uuid, text, text), public.hiring_add_note(uuid, text, text),
  public.hiring_save_l1(uuid, jsonb, jsonb, jsonb, text, boolean, text, text), public.hiring_am_member()
to authenticated;

-- ───────── Reference library (the purchased kit, owner only) ─────────
insert into storage.buckets (id, name, public) values ('hiring-reference', 'hiring-reference', false)
on conflict (id) do nothing;
create policy "owner reads the hiring reference" on storage.objects for select to authenticated
  using (bucket_id = 'hiring-reference' and private.is_owner());
