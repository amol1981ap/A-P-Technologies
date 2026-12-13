-- Academy Phase D: Ask the Academy, questions to answer, the FAQ, and time per person.
--
-- A doubt is one question a person typed. Claude answers it from the path's videos (the
-- `academy` edge function); if the videos don't have the answer, or the person says it did
-- not help, it waits for the path's manager or the owner. Their reply goes back to the person
-- and can be saved to the path's FAQ, so the next person gets it straight away.
--
-- Privacy: a doubt is seen only by the person who asked, the owner and that path's manager.
-- The FAQ holds questions and answers only, never who asked.

-- ───────── FAQ ─────────
create table public.academy_faq (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.academy_paths (id) on delete cascade,
  question text not null check (length(btrim(question)) between 3 and 1000),
  answer text not null check (length(btrim(answer)) between 1 and 4000),
  lesson_id uuid references public.academy_lessons (id) on delete set null,
  at_seconds int check (at_seconds >= 0),
  uses int not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index academy_faq_path_idx on public.academy_faq (path_id);
create trigger academy_faq_touch before update on public.academy_faq for each row execute function public.touch_updated_at();
alter table public.academy_faq enable row level security;

-- Is the signed-in user learning this path?
create or replace function private.academy_on_path(p_path uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_member() and exists (
    select 1 from public.academy_assignments a where a.path_id = p_path and a.person_id = (select auth.uid()))
$$;
revoke execute on function private.academy_on_path(uuid) from public, anon;
grant execute on function private.academy_on_path(uuid) to authenticated;

create policy "learners, manager or owner read the faq" on public.academy_faq for select to authenticated
  using (private.is_owner() or private.academy_manages_path(path_id) or private.academy_on_path(path_id));
create policy "manager or owner adds to the faq" on public.academy_faq for insert to authenticated
  with check ((private.is_owner() or private.academy_manages_path(path_id)) and created_by = (select auth.uid()));
create policy "manager or owner edits the faq" on public.academy_faq for update to authenticated
  using (private.is_owner() or private.academy_manages_path(path_id))
  with check (private.is_owner() or private.academy_manages_path(path_id));
create policy "manager or owner removes from the faq" on public.academy_faq for delete to authenticated
  using (private.is_owner() or private.academy_manages_path(path_id));

-- ───────── Doubts ─────────
create table public.academy_doubts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles (id) on delete cascade,
  path_id uuid not null references public.academy_paths (id) on delete cascade,
  -- The video the person was on when they asked (optional).
  lesson_id uuid references public.academy_lessons (id) on delete set null,
  question text not null check (length(btrim(question)) between 3 and 1000),
  -- What the person sees: Claude's answer, the FAQ answer, or the manager's reply.
  answer text,
  -- Claude's own answer, kept so the manager can see what was already said.
  ai_answer text,
  -- 'ai' (from the videos), 'faq' (a saved answer), 'manager' or 'owner' (typed reply).
  source text check (source in ('ai', 'faq', 'manager', 'owner')),
  -- Where in the videos: [{ lesson_id, title, module, at }]
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  faq_id uuid references public.academy_faq (id) on delete set null,
  -- answered: Claude or the FAQ answered · waiting: for the manager or owner · replied: they answered
  status text not null default 'waiting' check (status in ('answered', 'waiting', 'replied')),
  answered_by uuid references public.profiles (id) on delete set null,
  answered_at timestamptz,
  -- When the person last opened their answer, so a new reply can be flagged.
  seen_at timestamptz,
  helped boolean,
  cost_usd numeric(10, 5) not null default 0,
  created_at timestamptz not null default now()
);
create index academy_doubts_path_status_idx on public.academy_doubts (path_id, status);
create index academy_doubts_person_idx on public.academy_doubts (person_id, created_at desc);
alter table public.academy_doubts enable row level security;

create policy "own, manager or owner reads doubts" on public.academy_doubts for select to authenticated
  using (person_id = (select auth.uid()) or private.is_owner() or private.academy_manages_path(path_id));
-- No write policies: doubts change only through the functions below and the edge function.

-- Ask: saves the question as waiting. The edge function then tries to answer it from the videos.
create or replace function private.academy_open_doubt(p_path uuid, p_lesson uuid, p_question text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_q text := btrim(regexp_replace(coalesce(p_question, ''), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if v_me is null or not private.is_member() then raise exception 'Sign in again.'; end if;
  if not (private.academy_on_path(p_path) or private.is_owner() or private.academy_manages_path(p_path)) then
    raise exception 'You are not on this training path.';
  end if;
  if length(v_q) < 3 then raise exception 'Type your question first.'; end if;
  if length(v_q) > 1000 then raise exception 'Keep the question under 1000 letters.'; end if;
  if p_lesson is not null and not exists (
    select 1 from public.academy_lessons l join public.academy_modules m on m.id = l.module_id
    where l.id = p_lesson and m.path_id = p_path) then
    p_lesson := null;
  end if;
  if (select count(*) from public.academy_doubts d
      where d.person_id = v_me and d.created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is 30 questions today. Ask again tomorrow, or talk to your manager.';
  end if;
  insert into public.academy_doubts (person_id, path_id, lesson_id, question)
  values (v_me, p_path, p_lesson, v_q) returning id into v_id;
  return v_id;
end $$;

-- "That didn't help": sends the question on to the manager or owner.
create or replace function private.academy_escalate_doubt(p_doubt uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.academy_doubts set status = 'waiting', helped = false
  where id = p_doubt and person_id = auth.uid() and status = 'answered';
  if not found then raise exception 'This question is already with your manager.'; end if;
end $$;

-- The person read the answer (and whether it helped).
create or replace function private.academy_doubt_seen(p_doubt uuid, p_helped boolean)
returns void language sql security definer set search_path = '' as $$
  update public.academy_doubts
  set seen_at = now(), helped = coalesce(p_helped, helped)
  where id = p_doubt and person_id = auth.uid();
$$;

-- The manager or owner answers. Optionally saves it to the FAQ.
create or replace function private.academy_reply_doubt(p_doubt uuid, p_answer text, p_to_faq boolean, p_faq_question text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  d public.academy_doubts;
  v_answer text := btrim(coalesce(p_answer, ''));
  v_faq uuid;
  v_src jsonb;
begin
  select * into d from public.academy_doubts where id = p_doubt for update;
  if d.id is null then raise exception 'Question not found.'; end if;
  if not (private.is_owner() or private.academy_manages_path(d.path_id)) then
    raise exception 'Only the owner or this path''s manager can answer.';
  end if;
  if length(v_answer) < 1 then raise exception 'Type the answer first.'; end if;
  if length(v_answer) > 4000 then raise exception 'Keep the answer under 4000 letters.'; end if;
  v_faq := d.faq_id;
  if coalesce(p_to_faq, false) then
    v_src := d.sources -> 0;
    insert into public.academy_faq (path_id, question, answer, lesson_id, at_seconds, created_by)
    values (d.path_id, coalesce(nullif(btrim(coalesce(p_faq_question, '')), ''), d.question), v_answer,
            coalesce(nullif(v_src ->> 'lesson_id', '')::uuid, d.lesson_id), nullif(v_src ->> 'at', '')::int, auth.uid())
    returning id into v_faq;
  end if;
  update public.academy_doubts
  set answer = v_answer, source = case when private.is_owner() then 'owner' else 'manager' end,
      status = 'replied', answered_by = auth.uid(), answered_at = now(), seen_at = null, faq_id = v_faq
  where id = d.id;
  return v_faq;
end $$;

-- Which videos raise the most questions, and how many the videos could not answer.
create or replace function public.academy_most_asked(p_path uuid default null)
returns table (lesson_id uuid, lesson_title text, module_title text, path_id uuid, asked int, not_in_videos int, waiting int, last_asked timestamptz)
language sql stable security invoker set search_path = '' as $$
  select l.id, l.title, m.title, d.path_id,
         count(*)::int,
         count(*) filter (where d.ai_answer is null or d.helped = false)::int,
         count(*) filter (where d.status = 'waiting')::int,
         max(d.created_at)
  from public.academy_doubts d
  join public.academy_lessons l on l.id = coalesce(nullif(d.sources -> 0 ->> 'lesson_id', '')::uuid, d.lesson_id)
  join public.academy_modules m on m.id = l.module_id
  where (p_path is null or d.path_id = p_path)
    and (private.is_owner() or private.academy_manages_path(d.path_id))
  group by l.id, l.title, m.title, d.path_id
  order by count(*) desc, max(d.created_at) desc
  limit 30;
$$;

-- ───────── Time per person per module ─────────
-- Learning time (honest watch time) plus time spent in checks and tests, per person and module.
-- Rows follow the reader's access: own rows, plus everyone the reader manages (owner: all).
create or replace function public.academy_person_time()
returns table (person_id uuid, module_id uuid, path_id uuid, learn_seconds int, test_seconds int, finished boolean)
language sql stable security invoker set search_path = '' as $$
  with w as (
    select w.person_id, l.module_id, sum(w.learning_seconds)::int as secs,
           count(*) filter (where w.completed_at is not null) as done
    from public.academy_watch w
    join public.academy_lessons l on l.id = w.lesson_id and l.status = 'live'
    group by w.person_id, l.module_id
  ),
  t as (
    select a.person_id, a.module_id,
           sum(extract(epoch from (least(coalesce(a.submitted_at, a.started_at), a.started_at + interval '2 hours') - a.started_at)))::int as secs
    from public.academy_attempts a
    where a.submitted_at is not null
    group by a.person_id, a.module_id
  )
  select coalesce(w.person_id, t.person_id), m.id, m.path_id,
         coalesce(w.secs, 0), coalesce(t.secs, 0),
         coalesce(w.done, 0) >= (select count(*) from public.academy_lessons l2 where l2.module_id = m.id and l2.status = 'live')
           and (select count(*) from public.academy_lessons l2 where l2.module_id = m.id and l2.status = 'live') > 0
  from w
  full join t on t.person_id = w.person_id and t.module_id = w.module_id
  join public.academy_modules m on m.id = coalesce(w.module_id, t.module_id);
$$;

-- ───────── Public wrappers ─────────
create or replace function public.academy_open_doubt(p_path uuid, p_question text, p_lesson uuid default null)
returns uuid language sql security invoker set search_path = '' as $$ select private.academy_open_doubt(p_path, p_lesson, p_question) $$;
create or replace function public.academy_escalate_doubt(p_doubt uuid)
returns void language sql security invoker set search_path = '' as $$ select private.academy_escalate_doubt(p_doubt) $$;
create or replace function public.academy_doubt_seen(p_doubt uuid, p_helped boolean default null)
returns void language sql security invoker set search_path = '' as $$ select private.academy_doubt_seen(p_doubt, p_helped) $$;
create or replace function public.academy_reply_doubt(p_doubt uuid, p_answer text, p_to_faq boolean default false, p_faq_question text default null)
returns uuid language sql security invoker set search_path = '' as $$ select private.academy_reply_doubt(p_doubt, p_answer, p_to_faq, p_faq_question) $$;

revoke execute on function
  private.academy_open_doubt(uuid, uuid, text), private.academy_escalate_doubt(uuid),
  private.academy_doubt_seen(uuid, boolean), private.academy_reply_doubt(uuid, text, boolean, text)
from public, anon;
grant execute on function
  private.academy_open_doubt(uuid, uuid, text), private.academy_escalate_doubt(uuid),
  private.academy_doubt_seen(uuid, boolean), private.academy_reply_doubt(uuid, text, boolean, text)
to authenticated;

revoke execute on function
  public.academy_open_doubt(uuid, text, uuid), public.academy_escalate_doubt(uuid), public.academy_doubt_seen(uuid, boolean),
  public.academy_reply_doubt(uuid, text, boolean, text), public.academy_most_asked(uuid), public.academy_person_time()
from public, anon;
grant execute on function
  public.academy_open_doubt(uuid, text, uuid), public.academy_escalate_doubt(uuid), public.academy_doubt_seen(uuid, boolean),
  public.academy_reply_doubt(uuid, text, boolean, text), public.academy_most_asked(uuid), public.academy_person_time()
to authenticated;
