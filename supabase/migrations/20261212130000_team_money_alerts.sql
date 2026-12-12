-- Phase 3: team results, end-of-day reports, payment promises, new-lead alerts,
-- and quotes/customers limited to each salesperson's own.

-- ───────── Payment promises ─────────
alter table public.invoices add column if not exists promised_on date;
alter table public.invoices add column if not exists promise_note text;

-- ───────── Team results ─────────
-- Raw counts per person between two days (India time, both days included). Points are worked
-- out in the app from these counts so the weights live in one settings file.
-- The owner gets everyone; anyone else gets only their own row.
create or replace function public.team_results(p_from date, p_to date)
returns table (user_id uuid, full_name text, role public.app_role, calls int, connected int, quotes int, orders int)
language sql
stable
security definer
set search_path = ''
as $$
  with span as (
    select (p_from::timestamp at time zone 'Asia/Kolkata') as t0,
           ((p_to + 1)::timestamp at time zone 'Asia/Kolkata') as t1
  )
  select p.id,
         p.full_name,
         p.role,
         (select count(*) from public.lead_calls c, span
           where c.called_by = p.id and c.called_at >= span.t0 and c.called_at < span.t1)::int,
         (select count(*) from public.lead_calls c, span
           where c.called_by = p.id and c.called_at >= span.t0 and c.called_at < span.t1
             and c.outcome in ('interested', 'not_interested', 'call_back', 'send_quote', 'order_placed', 'not_now'))::int,
         (select count(*) from public.quotes q, span
           where q.created_by = p.id and q.sent_at >= span.t0 and q.sent_at < span.t1)::int,
         (select count(distinct s.lead_id) from public.lead_stage_changes s, span
           where s.changed_by = p.id and s.to_status = 'won' and s.changed_at >= span.t0 and s.changed_at < span.t1)::int
  from public.profiles p
  where p.active
    and p.role in ('owner', 'sales')
    and (private.is_owner() or p.id = auth.uid())
  order by p.full_name;
$$;
revoke execute on function public.team_results(date, date) from public, anon;
grant execute on function public.team_results(date, date) to authenticated;

-- ───────── End-of-day reports ─────────
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  calls int not null default 0,
  connected int not null default 0,
  quotes int not null default 0,
  orders int not null default 0,
  -- [{ "lead_id": uuid, "name": text, "reason": text }]
  missed jsonb not null default '[]'::jsonb check (jsonb_typeof(missed) = 'array'),
  note text,
  submitted_at timestamptz not null default now(),
  unique (user_id, day)
);
create index if not exists daily_reports_day_idx on public.daily_reports (day);
alter table public.daily_reports enable row level security;

drop policy if exists "owner or self reads day reports" on public.daily_reports;
create policy "owner or self reads day reports" on public.daily_reports
  for select to authenticated
  using (private.is_owner() or user_id = (select auth.uid()));
-- No insert/update policies: reports are written only through submit_day_report(),
-- which counts the numbers itself so they cannot be typed in.

create or replace function public.submit_day_report(p_missed jsonb default '[]'::jsonb, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_id uuid;
  r record;
begin
  if not private.has_role(array['owner', 'sales']::public.app_role[]) then
    raise exception 'Only sales can send a day report';
  end if;
  if p_missed is null or jsonb_typeof(p_missed) <> 'array' then
    raise exception 'Missed follow-ups must be a list';
  end if;
  if exists (select 1 from jsonb_array_elements(p_missed) e
             where coalesce(trim(e ->> 'reason'), '') = '') then
    raise exception 'Give a reason for every missed follow-up';
  end if;

  select * into r from public.team_results(v_day, v_day) t where t.user_id = auth.uid();

  insert into public.daily_reports as d (user_id, day, calls, connected, quotes, orders, missed, note, submitted_at)
  values (auth.uid(), v_day, coalesce(r.calls, 0), coalesce(r.connected, 0), coalesce(r.quotes, 0), coalesce(r.orders, 0),
          p_missed, nullif(trim(p_note), ''), now())
  on conflict (user_id, day) do update
    set calls = excluded.calls, connected = excluded.connected, quotes = excluded.quotes, orders = excluded.orders,
        missed = excluded.missed, note = excluded.note, submitted_at = now()
  returning d.id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.submit_day_report(jsonb, text) from public, anon;
grant execute on function public.submit_day_report(jsonb, text) to authenticated;

-- ───────── Quotes and customers: each salesperson sees their own ─────────
-- A quote is visible to a salesperson when they made it or it belongs to a lead they handle.
create or replace function private.quote_visible(p_created_by uuid, p_lead uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_owner()
      or (private.has_role(array['sales']::public.app_role[])
          and (p_created_by = auth.uid()
               or exists (select 1 from public.leads l
                          where l.id = p_lead and private.lead_in_scope(l.assigned_to))));
$$;

-- A customer is visible to a salesperson when they added it, or it is on a lead, quote or
-- order of theirs. Despatch and factory keep seeing every party (addresses, suppliers).
create or replace function private.party_visible(p_party uuid, p_created_by uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.has_role(array['sales']::public.app_role[])
      or p_created_by = auth.uid()
      or exists (select 1 from public.leads l
                 where l.party_id = p_party and private.lead_in_scope(l.assigned_to))
      or exists (select 1 from public.quotes q
                 where q.party_id = p_party and private.quote_visible(q.created_by, q.lead_id))
      or exists (select 1 from public.orders o
                 left join public.quotes q on q.id = o.quote_id
                 where o.party_id = p_party
                   and (o.created_by = auth.uid() or (q.id is not null and private.quote_visible(q.created_by, q.lead_id))));
$$;

revoke execute on function private.quote_visible(uuid, uuid) from public, anon;
revoke execute on function private.party_visible(uuid, uuid) from public, anon;
grant execute on function private.quote_visible(uuid, uuid) to authenticated;
grant execute on function private.party_visible(uuid, uuid) to authenticated;

drop policy if exists "sales reads quotes" on public.quotes;
create policy "sales reads quotes" on public.quotes
  for select to authenticated
  using (private.quote_visible(created_by, lead_id));

drop policy if exists "sales edits quotes" on public.quotes;
create policy "sales edits quotes" on public.quotes
  for update to authenticated
  using (private.quote_visible(created_by, lead_id))
  with check (private.has_role(array['owner', 'sales']::public.app_role[]));

drop policy if exists "sales reads quote items" on public.quote_items;
create policy "sales reads quote items" on public.quote_items
  for select to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id and private.quote_visible(q.created_by, q.lead_id)));

drop policy if exists "sales edits quote items" on public.quote_items;
create policy "sales edits quote items" on public.quote_items
  for update to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id and private.quote_visible(q.created_by, q.lead_id)))
  with check (private.has_role(array['owner', 'sales']::public.app_role[]));

drop policy if exists "sales deletes quote items" on public.quote_items;
create policy "sales deletes quote items" on public.quote_items
  for delete to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id and private.quote_visible(q.created_by, q.lead_id)));

drop policy if exists "members read parties" on public.parties;
create policy "members read parties" on public.parties
  for select to authenticated
  using (private.is_member() and private.party_visible(id, created_by));

drop policy if exists "owner or sales edit parties" on public.parties;
create policy "owner or sales edit parties" on public.parties
  for update to authenticated
  using (private.has_role(array['owner', 'sales']::public.app_role[]) and private.party_visible(id, created_by))
  with check (private.has_role(array['owner', 'sales']::public.app_role[]));

-- ───────── New-lead alerts ─────────
-- The app listens for new leads. Row security still applies, so each person only hears
-- about leads they are allowed to see.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leads') then
    alter publication supabase_realtime add table public.leads;
  end if;
end $$;
