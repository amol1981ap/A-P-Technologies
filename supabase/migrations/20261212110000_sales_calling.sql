-- Phase 2 of the sales upgrade: who owns each lead, the call log, stage history.
-- Adds tables and columns only. Existing leads stay unassigned, which every salesperson can see.

-- ───────── Leads: next step and contact times ─────────
alter table public.leads
  add column if not exists next_step text,
  add column if not exists last_called_at timestamptz,
  add column if not exists last_contacted_at timestamptz;

-- ───────── Who can see a lead ─────────
-- Owner: every lead. Sales: leads given to them, plus unassigned ones (new enquiries) until someone claims them.
create or replace function private.lead_in_scope(owner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_owner()
    or (private.has_role(array['sales']::public.app_role[]) and (owner is null or owner = (select auth.uid())))
$$;
revoke execute on function private.lead_in_scope(uuid) from public, anon;
grant execute on function private.lead_in_scope(uuid) to authenticated;

drop policy if exists "sales reads leads" on public.leads;
create policy "sales reads leads" on public.leads for select to authenticated
  using (private.lead_in_scope(assigned_to));
drop policy if exists "sales edits leads" on public.leads;
create policy "sales edits leads" on public.leads for update to authenticated
  using (private.lead_in_scope(assigned_to))
  with check (private.lead_in_scope(assigned_to));

-- A salesperson's new lead is theirs. Only the owner gives a lead to someone else.
create or replace function private.guard_lead_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null or private.is_owner() then return new; end if;
  if tg_op = 'INSERT' then
    if new.assigned_to is null or new.assigned_to <> me then new.assigned_to := me; end if;
    return new;
  end if;
  -- Update: a salesperson may only claim an unassigned lead for themselves.
  if new.assigned_to is distinct from old.assigned_to
     and not (old.assigned_to is null and new.assigned_to = me) then
    raise exception 'Only the owner can give a lead to someone else';
  end if;
  return new;
end $$;
revoke execute on function private.guard_lead_owner() from public, anon, authenticated;
drop trigger if exists leads_guard_owner on public.leads;
create trigger leads_guard_owner before insert or update on public.leads
  for each row execute function private.guard_lead_owner();

-- ───────── Stage history ─────────
create table if not exists public.lead_stage_changes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  from_status public.lead_status,
  to_status public.lead_status not null,
  note text,
  changed_by uuid references public.profiles (id) default auth.uid(),
  changed_at timestamptz not null default now()
);
create index if not exists lead_stage_changes_lead_idx on public.lead_stage_changes (lead_id, changed_at desc);
create index if not exists lead_stage_changes_by_idx on public.lead_stage_changes (changed_by);
alter table public.lead_stage_changes enable row level security;
create policy "scoped reads stage changes" on public.lead_stage_changes for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));

create or replace function private.log_lead_stage()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.lead_stage_changes (lead_id, from_status, to_status, note, changed_by)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status,
            case when new.status = 'lost' then new.lost_reason end, (select auth.uid()));
  end if;
  return new;
end $$;
revoke execute on function private.log_lead_stage() from public, anon, authenticated;
drop trigger if exists leads_log_stage on public.leads;
create trigger leads_log_stage after insert or update of status on public.leads
  for each row execute function private.log_lead_stage();

-- ───────── Calls ─────────
do $$ begin
  create type public.call_outcome as enum
    ('interested', 'not_interested', 'call_back', 'send_quote', 'order_placed', 'not_now', 'wrong_number', 'no_answer');
exception when duplicate_object then null; end $$;

create table if not exists public.lead_calls (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  called_by uuid not null references public.profiles (id) default auth.uid(),
  called_at timestamptz not null default now(),
  duration_sec integer check (duration_sec is null or duration_sec between 0 and 36000),
  outcome public.call_outcome not null,
  tags text[] not null default '{}',
  note text check (note is null or length(note) <= 2000),
  next_step text check (next_step is null or length(next_step) <= 200),
  next_date date
);
create index if not exists lead_calls_lead_idx on public.lead_calls (lead_id, called_at desc);
create index if not exists lead_calls_by_idx on public.lead_calls (called_by, called_at desc);
alter table public.lead_calls enable row level security;
create policy "scoped reads calls" on public.lead_calls for select to authenticated
  using (private.is_owner() or called_by = (select auth.uid()));
create policy "owner deletes calls" on public.lead_calls for delete to authenticated using (private.is_owner());
-- Calls are written only through log_call() below, so the lead moves in the same step.

-- Logs a call and moves the lead in one step. Runs as the caller, so row security decides
-- which leads they may log against; a lead they cannot see raises "Lead not found".
create or replace function public.log_call(
  p_lead uuid,
  p_outcome public.call_outcome,
  p_duration_sec integer default null,
  p_tags text[] default '{}',
  p_note text default null,
  p_next_step text default null,
  p_next_date date default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  l public.leads;
  new_status public.lead_status;
  step text := nullif(trim(coalesce(p_next_step, '')), '');
  due date := p_next_date;
  call_id uuid;
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if me is null or not private.has_role(array['owner', 'sales']::public.app_role[]) then
    raise exception 'Only the owner and sales can log calls';
  end if;
  select * into l from public.leads where id = p_lead for update;
  if not found or not private.lead_in_scope(l.assigned_to) then raise exception 'Lead not found'; end if;

  new_status := l.status;
  case p_outcome
    when 'interested' then
      if l.status in ('new', 'not_now') then new_status := 'contacted'; end if;
    when 'call_back' then
      if due is null then raise exception 'Pick the date to call back'; end if;
      step := coalesce(step, 'Call back');
      if l.status = 'new' then new_status := 'contacted'; end if;
    when 'send_quote' then
      step := coalesce(step, 'Send quote');
      due := coalesce(due, today);
      if l.status in ('new', 'not_now') then new_status := 'contacted'; end if;
    when 'order_placed' then
      new_status := 'won';
      step := null; due := null;
    when 'not_now' then
      if due is null then raise exception 'Pick the date to try again'; end if;
      new_status := 'not_now';
      step := coalesce(step, 'Call again');
    when 'not_interested' then
      new_status := 'lost';
      step := null; due := null;
    when 'wrong_number' then
      new_status := 'lost';
      step := null; due := null;
    when 'no_answer' then
      -- No stage change. Keep the existing next step unless a new one was given.
      step := coalesce(step, l.next_step);
      due := coalesce(due, l.next_follow_up);
  end case;

  insert into public.lead_calls (lead_id, called_by, duration_sec, outcome, tags, note, next_step, next_date)
  values (p_lead, me, p_duration_sec, p_outcome, coalesce(p_tags, '{}'), nullif(trim(coalesce(p_note, '')), ''), step, due)
  returning id into call_id;

  update public.leads set
    status = new_status,
    lost_reason = case
      when p_outcome = 'not_interested' then coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Not interested')
      when p_outcome = 'wrong_number' then 'Wrong number'
      else lost_reason end,
    next_step = step,
    next_follow_up = due,
    last_called_at = now(),
    last_contacted_at = case when p_outcome in ('no_answer', 'wrong_number') then last_contacted_at else now() end,
    assigned_to = coalesce(assigned_to, case when private.is_owner() then null else me end),
    notes = case
      when nullif(trim(coalesce(p_note, '')), '') is null then notes
      else left(concat_ws(E'\n', notes, to_char(now() at time zone 'Asia/Kolkata', 'DD Mon') || ': ' || trim(p_note)), 4000) end
  where id = p_lead;

  return call_id;
end $$;
revoke execute on function public.log_call(uuid, public.call_outcome, integer, text[], text, text, date) from public, anon;
grant execute on function public.log_call(uuid, public.call_outcome, integer, text[], text, text, date) to authenticated;
