-- ════════════════════════════════════════════════════════════════════════════
-- Business Brain
--
-- The Brain is Claude inside Control Centre. Anyone on the team asks a question in plain words
-- and it answers from live data. It reads the business ONLY through the brain_* functions below.
--
-- Safety rules, enforced here rather than in a prompt:
--   1. Every brain_* function is SECURITY INVOKER. It runs as the person asking, so the normal
--      row rules apply: a salesperson's Brain sees that salesperson's leads, never more.
--   2. No brain_* function returns a phone number, email, address, GSTIN or bank detail.
--   3. Functions that change data (brain_set_*, brain_move_*, ...) are only called after the
--      person presses Confirm in the app. The edge function parks them in brain_actions first.
--   4. The Brain's own records (profile, proposed actions, question log, lead reads) are written
--      only by the edge function with the service key. People can read their own.
-- ════════════════════════════════════════════════════════════════════════════

-- ───────── Helpers ─────────
create or replace function private.ist_today()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

create or replace function private.ist_date(ts timestamptz)
returns date language sql stable set search_path = '' as $$
  select (ts at time zone 'Asia/Kolkata')::date
$$;

-- Readable product name, e.g. "12 mm ribbed" or "10 mm sand-coated bent-up".
create or replace function private.product_label(p_product uuid)
returns text language sql stable set search_path = '' as $$
  select p.diameter_mm || ' mm ' || replace(p.surface::text, '_', '-')
         || case when p.shape::text = 'bent_up' then ' bent-up' else '' end
  from public.products p where p.id = p_product
$$;

-- One active team member by (part of) their name. Raises a plain error the Brain can read.
create or replace function private.person_by_name(p_name text)
returns uuid language plpgsql stable set search_path = '' as $$
declare v_ids uuid[];
begin
  select array_agg(id) into v_ids from public.profiles
   where active and full_name ilike '%' || trim(p_name) || '%';
  if coalesce(array_length(v_ids, 1), 0) = 0 then
    raise exception 'Nobody on the team is called "%".', p_name;
  elsif array_length(v_ids, 1) > 1 then
    raise exception 'More than one person matches "%". Use their full name.', p_name;
  end if;
  return v_ids[1];
end $$;

revoke execute on function private.ist_today(), private.ist_date(timestamptz),
  private.product_label(uuid), private.person_by_name(text) from public, anon;
grant execute on function private.ist_today(), private.ist_date(timestamptz),
  private.product_label(uuid), private.person_by_name(text) to authenticated;

-- ───────── The Brain's own tables ─────────

-- The business profile: one page about A P Technologies that goes into every question.
-- The owner edits it in the app (More › Business Brain › Business profile).
create table if not exists public.brain_profile (
  id smallint primary key default 1 check (id = 1),
  profile text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);
create index if not exists brain_profile_updated_by_idx on public.brain_profile (updated_by);
drop trigger if exists brain_profile_touch on public.brain_profile;
create trigger brain_profile_touch before update on public.brain_profile
  for each row execute function public.touch_updated_at();
alter table public.brain_profile enable row level security;
create policy "owner reads brain profile" on public.brain_profile for select to authenticated
  using (private.is_owner());
create policy "owner edits brain profile" on public.brain_profile for update to authenticated
  using (private.is_owner()) with check (private.is_owner());

-- The Analyst's short read of each lead (written by Claude Haiku from the lead, its calls and quotes).
create table if not exists public.lead_reads (
  lead_id uuid primary key references public.leads (id) on delete cascade,
  heat text not null check (heat in ('hot', 'warm', 'cold')),
  summary text not null,
  buying_signals text[] not null default '{}',
  objections text[] not null default '{}',
  next_step text not null,
  next_step_in_days int not null default 0,
  risk text not null check (risk in ('low', 'medium', 'high')),
  model text not null,
  read_at timestamptz not null default now()
);
alter table public.lead_reads enable row level security;
create policy "scoped reads lead reads" on public.lead_reads for select to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id));

-- Changes the Brain proposed. A person confirms (runs once) or cancels. Doubles as the audit log.
create table if not exists public.brain_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  tool text not null,
  input jsonb not null,
  summary text not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed', 'cancelled')),
  result jsonb,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists brain_actions_user_idx on public.brain_actions (user_id, created_at desc);
alter table public.brain_actions enable row level security;
create policy "owner or self reads brain actions" on public.brain_actions for select to authenticated
  using (private.is_owner() or user_id = (select auth.uid()));

-- Every question, brief and lead read: who, what it cost, and what it answered.
create table if not exists public.brain_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id),
  kind text not null check (kind in ('ask', 'brief', 'analyse')),
  question text,
  answer text,
  tools text[] not null default '{}',
  model text,
  cost_usd numeric(10, 5) not null default 0,
  ms int,
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists brain_log_user_idx on public.brain_log (user_id, created_at desc);
create index if not exists brain_log_created_idx on public.brain_log (created_at desc);
alter table public.brain_log enable row level security;
create policy "owner or self reads brain log" on public.brain_log for select to authenticated
  using (private.is_owner() or user_id = (select auth.uid()));

-- ════════════════════════════════════════════════════════════════════════════
-- READ TOOLS. One overview per department, then find / get.
-- ════════════════════════════════════════════════════════════════════════════

-- Value of a quote or order line, GST included.
create or replace function private.line_value(metres numeric, kg_per_m numeric, rate_per_kg numeric, gst_percent numeric)
returns numeric language sql immutable set search_path = '' as $$
  select coalesce(metres, 0) * coalesce(kg_per_m, 0) * coalesce(rate_per_kg, 0) * (1 + coalesce(gst_percent, 0) / 100)
$$;
revoke execute on function private.line_value(numeric, numeric, numeric, numeric) from public, anon;
grant execute on function private.line_value(numeric, numeric, numeric, numeric) to authenticated;

-- ───────── Sales ─────────
create or replace function public.brain_sales_overview()
returns jsonb language sql stable set search_path = '' as $$
  with t as (select private.ist_today() as d, date_trunc('month', private.ist_today())::date as m),
  q as (
    select q.id, q.status, q.sent_at, q.followups_done,
           coalesce((select sum(private.line_value(i.metres, i.kg_per_m, i.rate_per_kg, i.gst_percent))
                       from public.quote_items i where i.quote_id = q.id), 0) as value
    from public.quotes q
  )
  select jsonb_build_object(
    'today', t.d,
    'leads_by_stage', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.leads group by status) s), '{}'),
    'new_leads_never_called', (select count(*) from public.leads where status = 'new' and last_called_at is null),
    'follow_ups_due_today', (select count(*) from public.leads where status not in ('won', 'lost') and next_follow_up = t.d),
    'follow_ups_overdue', (select count(*) from public.leads where status not in ('won', 'lost') and next_follow_up < t.d),
    'unassigned_open_leads', (select count(*) from public.leads where assigned_to is null and status not in ('won', 'lost')),
    'open_quotes', (select jsonb_build_object(
        'count', count(*),
        'value_rupees_incl_gst', round(coalesce(sum(value), 0)),
        'nudge_due', count(*) filter (where followups_done < 3
           and private.ist_date(sent_at) <= t.d - (array[3, 7, 12])[followups_done + 1]),
        'older_than_15_days', count(*) filter (where private.ist_date(sent_at) < t.d - 15))
      from q where status = 'sent'),
    'this_month', jsonb_build_object(
      'new_leads', (select count(*) from public.leads where private.ist_date(created_at) >= t.m),
      'quotes_sent', (select count(*) from q where private.ist_date(sent_at) >= t.m),
      'quotes_value_rupees', (select round(coalesce(sum(value), 0)) from q where private.ist_date(sent_at) >= t.m),
      'won', (select count(distinct lead_id) from public.lead_stage_changes where to_status = 'won' and private.ist_date(changed_at) >= t.m),
      'lost', (select count(distinct lead_id) from public.lead_stage_changes where to_status = 'lost' and private.ist_date(changed_at) >= t.m)),
    'calls_today', (select count(*) from public.lead_calls where private.ist_date(called_at) = t.d),
    'leads_by_source', coalesce((select jsonb_agg(to_jsonb(x) order by x.leads desc) from (
        select source, count(*) as leads, count(*) filter (where status = 'won') as won
        from public.leads group by source) x), '[]'),
    'leads_by_score', coalesce((select jsonb_object_agg(score, n) from (
        select coalesce(score::text, 'not scored') as score, count(*) n from public.leads group by 1) s), '{}'),
    'prospects_by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.prospects group by status) s), '{}')
  )
  from t
$$;

create or replace function public.brain_find_leads(
  p_stage text default null,
  p_score text default null,
  p_heat text default null,
  p_source text default null,
  p_owner text default null,
  p_overdue_only boolean default false,
  p_never_called boolean default false,
  p_text text default null,
  p_limit int default 20
)
returns jsonb language sql stable set search_path = '' as $$
  with f as (
    select l.id, l.contact_name, l.company, l.buyer_role, l.project_type, l.location, l.quantity_note,
           l.source, l.campaign, l.score, l.status, o.full_name as owner,
           l.next_follow_up, l.next_step, l.last_called_at, l.created_at, l.updated_at, l.lost_reason,
           case when r.lead_id is null then null
                else jsonb_build_object('heat', r.heat, 'summary', r.summary, 'next_step', r.next_step, 'risk', r.risk) end as ai_read
    from public.leads l
    left join public.profiles o on o.id = l.assigned_to
    left join public.lead_reads r on r.lead_id = l.id
    where (p_stage is null or l.status::text = p_stage)
      and (p_score is null or l.score::text = p_score)
      and (p_heat is null or r.heat = p_heat)
      and (p_source is null or l.source::text = p_source)
      and (p_owner is null
           or (lower(p_owner) = 'unassigned' and l.assigned_to is null)
           or o.full_name ilike '%' || p_owner || '%')
      and (not coalesce(p_overdue_only, false)
           or (l.status not in ('won', 'lost') and l.next_follow_up < private.ist_today()))
      and (not coalesce(p_never_called, false) or l.last_called_at is null)
      and (p_text is null
           or concat_ws(' ', l.contact_name, l.company, l.buyer_role, l.project_type, l.location,
                        l.quantity_note, l.notes, l.next_step, l.campaign) ilike '%' || p_text || '%')
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'leads', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select * from f order by coalesce(f.updated_at, f.created_at) desc
        limit least(greatest(coalesce(p_limit, 20), 1), 100)) x), '[]'))
$$;

create or replace function public.brain_get_lead(p_id uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare v_lead public.leads; v_out jsonb;
begin
  select * into v_lead from public.leads where id = p_id;
  if not found then raise exception 'No lead with id % that you can see.', p_id; end if;

  select jsonb_build_object(
    'lead', (to_jsonb(v_lead) - 'phone' - 'party_id' - 'created_by' - 'influencer_id' - 'assigned_to')
            || jsonb_build_object('owner', (select full_name from public.profiles where id = v_lead.assigned_to)),
    'party', (select jsonb_build_object('name', pa.name, 'type', pa.type, 'city', pa.city, 'state', pa.state)
                from public.parties pa where pa.id = v_lead.party_id),
    'ai_read', (select to_jsonb(r) - 'lead_id' from public.lead_reads r where r.lead_id = p_id),
    'calls', coalesce((select jsonb_agg(jsonb_build_object(
                'at', c.called_at, 'by', p.full_name, 'outcome', c.outcome,
                'minutes', round(coalesce(c.duration_sec, 0) / 60.0, 1), 'note', c.note,
                'next_step', c.next_step, 'next_date', c.next_date, 'tags', c.tags) order by c.called_at)
              from public.lead_calls c left join public.profiles p on p.id = c.called_by
              where c.lead_id = p_id), '[]'),
    'stage_history', coalesce((select jsonb_agg(jsonb_build_object(
                'at', s.changed_at, 'from', s.from_status, 'to', s.to_status, 'by', p.full_name, 'note', s.note)
                order by s.changed_at)
              from public.lead_stage_changes s left join public.profiles p on p.id = s.changed_by
              where s.lead_id = p_id), '[]'),
    'quotes', coalesce((select jsonb_agg(jsonb_build_object(
                'id', q.id, 'number', q.number, 'status', q.status, 'sent_at', q.sent_at,
                'valid_until', q.valid_until, 'followups_done', q.followups_done, 'closed_reason', q.closed_reason,
                'value_rupees_incl_gst', (select round(coalesce(sum(private.line_value(i.metres, i.kg_per_m, i.rate_per_kg, i.gst_percent)), 0))
                                            from public.quote_items i where i.quote_id = q.id),
                'items', (select coalesce(jsonb_agg(jsonb_build_object('product', private.product_label(i.product_id),
                                            'metres', i.metres, 'rate_per_kg', i.rate_per_kg)), '[]')
                            from public.quote_items i where i.quote_id = q.id))
                order by q.created_at)
              from public.quotes q where q.lead_id = p_id), '[]')
  ) into v_out;
  return v_out;
end $$;

create or replace function public.brain_find_quotes(
  p_status text default 'sent',
  p_nudge_due_only boolean default false,
  p_owner text default null,
  p_limit int default 20
)
returns jsonb language sql stable set search_path = '' as $$
  with f as (
    select q.id, q.number, q.status, q.sent_at, q.valid_until, q.followups_done, q.closed_reason,
           private.ist_today() - private.ist_date(q.sent_at) as days_since_sent,
           coalesce(l.company, pa.name, l.contact_name) as customer,
           l.id as lead_id, l.contact_name, p.full_name as made_by,
           (select round(coalesce(sum(private.line_value(i.metres, i.kg_per_m, i.rate_per_kg, i.gst_percent)), 0))
              from public.quote_items i where i.quote_id = q.id) as value_rupees_incl_gst,
           (select round(coalesce(sum(i.metres), 0)) from public.quote_items i where i.quote_id = q.id) as metres
    from public.quotes q
    left join public.leads l on l.id = q.lead_id
    left join public.parties pa on pa.id = q.party_id
    left join public.profiles p on p.id = q.created_by
    where (p_status is null or q.status::text = p_status)
      and (p_owner is null or p.full_name ilike '%' || p_owner || '%')
      and (not coalesce(p_nudge_due_only, false)
           or (q.status = 'sent' and q.followups_done < 3
               and private.ist_date(q.sent_at) <= private.ist_today() - (array[3, 7, 12])[q.followups_done + 1]))
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'total_value_rupees_incl_gst', (select coalesce(sum(value_rupees_incl_gst), 0) from f),
    'quotes', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select * from f order by f.sent_at nulls last
        limit least(greatest(coalesce(p_limit, 20), 1), 100)) x), '[]'))
$$;

-- ───────── Orders and despatch ─────────
create or replace function public.brain_orders_overview()
returns jsonb language sql stable set search_path = '' as $$
  with t as (select private.ist_today() as d),
  o as (
    select o.id, o.stage, o.due_date, o.created_at,
           (select sum(private.line_value(i.metres, i.kg_per_m, i.rate_per_kg, i.gst_percent))
              from public.order_items i where i.order_id = o.id) as value
    from public.orders o
  )
  select jsonb_build_object(
    'today', t.d,
    'orders_by_stage', coalesce((select jsonb_object_agg(stage, n) from (select stage, count(*) n from o group by stage) s), '{}'),
    'open_orders', (select jsonb_build_object('count', count(*), 'value_rupees_incl_gst', round(sum(value)))
                      from o where stage not in ('delivered', 'cancelled')),
    'late', (select jsonb_build_object('count', count(*), 'value_rupees_incl_gst', round(sum(value)))
               from o where stage not in ('delivered', 'cancelled') and due_date < t.d),
    'due_next_7_days', (select count(*) from o where stage not in ('delivered', 'cancelled')
                          and due_date between t.d and t.d + 7),
    'won_this_month', (select jsonb_build_object('count', count(*), 'value_rupees_incl_gst', round(sum(value)))
                         from o where stage <> 'cancelled' and private.ist_date(created_at) >= date_trunc('month', t.d)::date),
    'despatches_by_status', coalesce((select jsonb_object_agg(status, n) from (
        select status, count(*) n from public.despatches group by status) s), '{}'),
    'note', 'Order values are blank for people who cannot see prices.'
  )
  from t
$$;

create or replace function public.brain_find_orders(
  p_stage text default null,
  p_late_only boolean default false,
  p_customer text default null,
  p_limit int default 20
)
returns jsonb language sql stable set search_path = '' as $$
  with f as (
    select o.id, o.number, o.po_number, o.stage, o.due_date, o.created_at, pa.name as customer, pa.city,
           greatest(0, private.ist_today() - o.due_date) as days_late,
           (select round(sum(i.metres)) from public.order_items i where i.order_id = o.id) as metres,
           (select round(sum(private.line_value(i.metres, i.kg_per_m, i.rate_per_kg, i.gst_percent)))
              from public.order_items i where i.order_id = o.id) as value_rupees_incl_gst,
           (select coalesce(jsonb_agg(jsonb_build_object('product', private.product_label(i.product_id), 'metres', i.metres)), '[]')
              from public.order_items i where i.order_id = o.id) as items,
           (select jsonb_agg(jsonb_build_object('number', d.number, 'status', d.status, 'delivered_at', d.delivered_at))
              from public.despatches d where d.order_id = o.id) as despatches
    from public.orders o
    left join public.parties pa on pa.id = o.party_id
    where (p_stage is null or o.stage::text = p_stage)
      and (p_customer is null or pa.name ilike '%' || p_customer || '%')
      and (not coalesce(p_late_only, false)
           or (o.stage not in ('delivered', 'cancelled') and o.due_date < private.ist_today()))
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'orders', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select * from f order by f.due_date nulls last
        limit least(greatest(coalesce(p_limit, 20), 1), 100)) x), '[]'))
$$;

-- ───────── Factory and stock ─────────
create or replace function public.brain_factory_overview()
returns jsonb language sql stable set search_path = '' as $$
  with t as (select private.ist_today() as d),
  p as (select * from public.production_entries)
  select jsonb_build_object(
    'today', t.d,
    'production_last_7_days', (select jsonb_build_object('good_m', coalesce(sum(good_m), 0), 'scrap_m', coalesce(sum(scrap_m), 0),
        'scrap_percent', round(100 * coalesce(sum(scrap_m), 0) / nullif(sum(good_m) + sum(scrap_m), 0), 1), 'entries', count(*))
      from p where entry_date > t.d - 7),
    'production_last_30_days', (select jsonb_build_object('good_m', coalesce(sum(good_m), 0), 'scrap_m', coalesce(sum(scrap_m), 0),
        'scrap_percent', round(100 * coalesce(sum(scrap_m), 0) / nullif(sum(good_m) + sum(scrap_m), 0), 1),
        'resin_kg', coalesce(sum(resin_kg), 0), 'roving_kg', coalesce(sum(roving_kg), 0))
      from p where entry_date > t.d - 30),
    'last_production_date', (select max(entry_date) from p),
    'finished_stock', coalesce((select jsonb_agg(jsonb_build_object(
        'product', private.product_label(s.product_id), 'on_hand_m', s.on_hand_m, 'reorder_level_m', s.reorder_level_m,
        'below_reorder', s.on_hand_m < s.reorder_level_m) order by s.on_hand_m desc)
      from public.finished_stock s where s.on_hand_m <> 0 or s.reorder_level_m > 0), '[]'),
    'products_with_no_stock', (select count(*) from public.finished_stock where on_hand_m <= 0),
    'raw_materials', coalesce((select jsonb_agg(jsonb_build_object(
        'name', r.name, 'unit', r.unit, 'on_hand', r.on_hand, 'avg_daily_use', round(r.avg_daily_use, 2),
        'days_left', case when r.on_hand > 0 and r.avg_daily_use > 0 then floor(r.on_hand / r.avg_daily_use) end) order by r.sort)
      from public.raw_material_stock r), '[]'),
    'batch_tests_last_30_days', (select count(*) from public.batch_tests where tested_on > t.d - 30),
    'open_purchase_orders', (select count(*) from public.purchase_orders where status = 'ordered'),
    'note', 'Raw material and purchase figures show 0 for people who cannot see them. A negative on_hand means usage was recorded but the opening stock or purchase was not entered.'
  )
  from t
$$;

-- ───────── Money (owner only, by the row rules on invoices and payments) ─────────
create or replace function public.brain_money_overview()
returns jsonb language sql stable set search_path = '' as $$
  with t as (select private.ist_today() as d, date_trunc('month', private.ist_today())::date as m),
  b as (
    select ib.*, i.promised_on, i.party_id as pid
    from public.invoice_balances ib join public.invoices i on i.id = ib.invoice_id
    where ib.status = 'issued'
  )
  select jsonb_build_object(
    'today', t.d,
    'all_issued_invoices', (select jsonb_build_object('count', count(*), 'invoiced_rupees', coalesce(sum(total), 0),
        'collected_rupees', coalesce(sum(paid), 0), 'still_owed_rupees', coalesce(sum(balance), 0)) from b),
    'overdue', (select jsonb_build_object('invoices', count(*), 'rupees', coalesce(sum(balance), 0))
                  from b where balance > 0 and due_date < t.d),
    'collected_this_month_rupees', (select coalesce(sum(amount), 0) from public.payments where received_on >= t.m),
    'collected_last_month_rupees', (select coalesce(sum(amount), 0) from public.payments
                                     where received_on >= (t.m - interval '1 month')::date and received_on < t.m),
    'invoiced_this_month_rupees', (select coalesce(sum(i.total), 0) from public.invoices i
                                     where i.status = 'issued' and i.invoice_date >= t.m),
    'promises', (select jsonb_build_object(
        'due_today', count(*) filter (where promised_on = t.d),
        'broken', count(*) filter (where promised_on < t.d),
        'broken_rupees', coalesce(sum(balance) filter (where promised_on < t.d), 0))
      from b where balance > 0 and promised_on is not null),
    'biggest_balances', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select pa.name as customer, sum(b.balance) as owed_rupees, max(b.days_overdue) as most_days_overdue, count(*) as invoices
        from b left join public.parties pa on pa.id = b.pid
        where b.balance > 0 group by pa.name order by sum(b.balance) desc limit 5) x), '[]'),
    'we_owe_suppliers_rupees', (select coalesce(sum(total), 0) from public.purchase_orders
                                  where status = 'received' and paid_on is null)
  )
  from t
$$;

create or replace function public.brain_unpaid_invoices(
  p_overdue_only boolean default false,
  p_customer text default null,
  p_limit int default 25
)
returns jsonb language sql stable set search_path = '' as $$
  with f as (
    select i.id, i.number, pa.name as customer, i.invoice_date, i.due_date,
           ib.total as total_rupees, ib.paid as paid_rupees, ib.balance as owed_rupees, ib.days_overdue,
           i.promised_on, i.promise_note, i.reminders_sent, i.last_reminder_at,
           o.number as order_number, o.stage as order_stage
    from public.invoices i
    join public.invoice_balances ib on ib.invoice_id = i.id
    left join public.parties pa on pa.id = i.party_id
    left join public.orders o on o.id = i.order_id
    where i.status = 'issued' and ib.balance > 0
      and (not coalesce(p_overdue_only, false) or i.due_date < private.ist_today())
      and (p_customer is null or pa.name ilike '%' || p_customer || '%')
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'owed_rupees', (select coalesce(sum(owed_rupees), 0) from f),
    'invoices', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select * from f order by f.due_date
        limit least(greatest(coalesce(p_limit, 25), 1), 100)) x), '[]'))
$$;

-- ───────── Marketing (owner only, by the row rules on marketing_spend) ─────────
create or replace function public.brain_marketing_overview(p_months int default 3)
returns jsonb language sql stable set search_path = '' as $$
  with t as (select (date_trunc('month', private.ist_today()) - make_interval(months => least(greatest(coalesce(p_months, 3), 1), 12) - 1))::date as since),
  l as (select * from public.leads, t where private.ist_date(created_at) >= t.since),
  s as (select ms.* from public.marketing_spend ms, t where ms.month >= t.since)
  select jsonb_build_object(
    'since', t.since,
    'by_source', coalesce((select jsonb_agg(to_jsonb(x) order by x.leads desc) from (
        select src as source,
               (select count(*) from l where l.source = src) as leads,
               (select count(*) from l where l.source = src and l.status = 'won') as won,
               (select count(*) from l where l.source = src and l.score = 'hot') as hot,
               (select coalesce(sum(amount), 0) from s where s.source = src) as spend_rupees,
               round((select coalesce(sum(amount), 0) from s where s.source = src)
                     / nullif((select count(*) from l where l.source = src), 0)) as cost_per_lead_rupees
        from (select source as src from l union select source from s) u) x), '[]'),
    'by_campaign', coalesce((select jsonb_agg(to_jsonb(x) order by x.leads desc) from (
        select campaign, count(*) as leads, count(*) filter (where status = 'won') as won,
               count(*) filter (where score = 'hot') as hot
        from l where campaign is not null group by campaign) x), '[]'),
    'spend_by_month', coalesce((select jsonb_agg(to_jsonb(x) order by x.month) from (
        select month, sum(amount) as rupees from s group by month) x), '[]'),
    'note', 'Spend comes from what is entered in Leads › Growth. Meta ad spend is only here once it is entered.'
  )
  from t
$$;

-- ───────── Team ─────────
create or replace function public.brain_team_overview(p_period text default 'week')
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_today date := private.ist_today();
  v_from date := case p_period
                   when 'today' then v_today
                   when 'month' then date_trunc('month', v_today)::date
                   else date_trunc('week', v_today)::date end;
begin
  return jsonb_build_object(
    'period', coalesce(p_period, 'week'), 'from', v_from, 'to', v_today,
    'daily_call_target_per_person', 40,
    'points_rule', 'call 1, connected 2, quote sent 10, order won 50',
    'results', coalesce((select jsonb_agg(jsonb_build_object(
        'name', r.full_name, 'role', r.role, 'calls', r.calls, 'connected', r.connected, 'quotes', r.quotes, 'orders', r.orders,
        'points', r.calls + 2 * r.connected + 10 * r.quotes + 50 * r.orders))
      from public.team_results(v_from, v_today) r), '[]'),
    'leads_owned', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select coalesce(p.full_name, 'Unassigned') as name,
               count(*) filter (where l.status not in ('won', 'lost')) as open,
               count(*) filter (where l.status not in ('won', 'lost') and l.next_follow_up < v_today) as overdue
        from public.leads l left join public.profiles p on p.id = l.assigned_to
        group by p.full_name) x), '[]'),
    'day_reports_today', coalesce((select jsonb_agg(jsonb_build_object('name', p.full_name, 'calls', d.calls,
          'missed_follow_ups', jsonb_array_length(d.missed), 'note', d.note))
      from public.daily_reports d join public.profiles p on p.id = d.user_id where d.day = v_today), '[]'),
    'open_tasks', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select p.full_name as name, count(*) as open, count(*) filter (where t.due_date < v_today) as overdue
        from public.tasks t join public.profiles p on p.id = t.assigned_to
        where t.status = 'open' group by p.full_name) x), '[]')
  );
end $$;

-- ════════════════════════════════════════════════════════════════════════════
-- WRITE TOOLS. Only ever called after a person presses Confirm.
-- Each runs as that person, so the usual rules and guards still apply.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.brain_set_follow_up(p_lead uuid, p_date date, p_next_step text)
returns jsonb language plpgsql set search_path = '' as $$
declare v_name text;
begin
  if p_date is null then raise exception 'Give a follow-up date.'; end if;
  update public.leads set next_follow_up = p_date, next_step = nullif(trim(p_next_step), '')
   where id = p_lead returning coalesce(company, contact_name) into v_name;
  if not found then raise exception 'No lead with that id that you can change.'; end if;
  return jsonb_build_object('lead', v_name, 'next_follow_up', p_date, 'next_step', p_next_step);
end $$;

create or replace function public.brain_move_lead(p_lead uuid, p_status text, p_reason text)
returns jsonb language plpgsql set search_path = '' as $$
declare v_from public.lead_status; v_name text;
  v_note text := '[' || to_char(private.ist_today(), 'DD Mon') || ', via Business Brain] ';
begin
  if p_status not in ('new', 'contacted', 'quoted', 'not_now', 'won', 'lost') then
    raise exception 'Unknown stage "%".', p_status;
  end if;
  if p_status = 'lost' and coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why the lead was lost.';
  end if;
  select status into v_from from public.leads where id = p_lead;
  if not found then raise exception 'No lead with that id that you can change.'; end if;
  update public.leads
     set status = p_status::public.lead_status,
         lost_reason = case when p_status = 'lost' then trim(p_reason) else lost_reason end,
         notes = concat_ws(E'\n', nullif(notes, ''),
                   v_note || 'Moved to ' || p_status || coalesce(': ' || nullif(trim(p_reason), ''), ''))
   where id = p_lead
   returning coalesce(company, contact_name) into v_name;
  return jsonb_build_object('lead', v_name, 'from', v_from, 'to', p_status);
end $$;

create or replace function public.brain_assign_lead(p_lead uuid, p_person text)
returns jsonb language plpgsql set search_path = '' as $$
declare v_to uuid := private.person_by_name(p_person); v_name text;
begin
  update public.leads set assigned_to = v_to where id = p_lead
   returning coalesce(company, contact_name) into v_name;
  if not found then raise exception 'No lead with that id that you can change.'; end if;
  return jsonb_build_object('lead', v_name, 'given_to', (select full_name from public.profiles where id = v_to));
end $$;

create or replace function public.brain_add_task(p_person text, p_title text, p_due date default null, p_detail text default null)
returns jsonb language plpgsql set search_path = '' as $$
declare v_to uuid := private.person_by_name(p_person); v_id uuid;
begin
  insert into public.tasks (title, detail, assigned_to, due_date, created_by)
  values (trim(p_title), nullif(trim(p_detail), ''), v_to, p_due, (select auth.uid()))
  returning id into v_id;
  return jsonb_build_object('task_id', v_id, 'for', (select full_name from public.profiles where id = v_to), 'due', p_due);
end $$;

create or replace function public.brain_set_promise(p_invoice uuid, p_date date, p_note text default null)
returns jsonb language plpgsql set search_path = '' as $$
declare v_number text;
begin
  update public.invoices set promised_on = p_date, promise_note = nullif(trim(p_note), '')
   where id = p_invoice and status = 'issued' returning number into v_number;
  if not found then raise exception 'No issued invoice with that id that you can change.'; end if;
  return jsonb_build_object('invoice', v_number, 'promised_on', p_date);
end $$;

create or replace function public.brain_record_payment(
  p_invoice uuid, p_amount numeric, p_mode text, p_received_on date default null, p_reference text default null
)
returns jsonb language plpgsql set search_path = '' as $$
declare v_inv public.invoices; v_left numeric;
begin
  if coalesce(p_amount, 0) <= 0 then raise exception 'The amount must be more than zero.'; end if;
  if p_mode not in ('bank_transfer', 'upi', 'cheque', 'cash', 'other') then
    raise exception 'Mode must be bank_transfer, upi, cheque, cash or other.';
  end if;
  select * into v_inv from public.invoices where id = p_invoice;
  if not found then raise exception 'No invoice with that id that you can see.'; end if;
  insert into public.payments (invoice_id, party_id, amount, received_on, mode, reference, recorded_by)
  values (v_inv.id, v_inv.party_id, p_amount, coalesce(p_received_on, private.ist_today()),
          p_mode::public.payment_mode, nullif(trim(p_reference), ''), (select auth.uid()));
  select balance into v_left from public.invoice_balances where invoice_id = v_inv.id;
  return jsonb_build_object('invoice', v_inv.number, 'recorded_rupees', p_amount, 'still_owed_rupees', v_left);
end $$;

-- ───────── Who may call what ─────────
do $$
declare f text;
begin
  foreach f in array array[
    'public.brain_sales_overview()',
    'public.brain_find_leads(text, text, text, text, text, boolean, boolean, text, int)',
    'public.brain_get_lead(uuid)',
    'public.brain_find_quotes(text, boolean, text, int)',
    'public.brain_orders_overview()',
    'public.brain_find_orders(text, boolean, text, int)',
    'public.brain_factory_overview()',
    'public.brain_money_overview()',
    'public.brain_unpaid_invoices(boolean, text, int)',
    'public.brain_marketing_overview(int)',
    'public.brain_team_overview(text)',
    'public.brain_set_follow_up(uuid, date, text)',
    'public.brain_move_lead(uuid, text, text)',
    'public.brain_assign_lead(uuid, text)',
    'public.brain_add_task(text, text, date, text)',
    'public.brain_set_promise(uuid, date, text)',
    'public.brain_record_payment(uuid, numeric, text, date, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ───────── First draft of the business profile (the owner corrects it in the app) ─────────
insert into public.brain_profile (id, profile) values (1, $profile$
# A P Technologies

## Who we are
A P Technologies makes and sells GFRP (glass fibre) rebars from our own works at Mangaon, Hatkanagale, Kolhapur. Office in Kolhapur, Maharashtra. Owner: Amol K Patil. GFRP rebar does not rust, weighs about a quarter of steel, has high tensile strength and lower life-cycle cost. It is non-conductive and non-magnetic. Steel is our main competitor, more than other GFRP makers.

## What we sell
- Straight rebars, ribbed or sand-coated, 8, 10, 12, 16, 18, 20, 22 and 24 mm. List price ₹150 per kg plus 18% GST.
- Bent-up bars, stirrups and bends, made in the factory only (GFRP cannot be bent at site). List price ₹180 per kg plus 18% GST.
- We price by weight (₹ per kg) and customers order in metres. Weight per metre depends on diameter and surface.
- Margins and the lowest price we accept: not set yet.

## Who buys
- EPC and civil contractors doing drains, culverts, crash barriers, flooring, sewage and STP work, highways (NHAI, MoRTH), bridges, coastal and marine structures.
- Builders and developers, dealers, and government departments.
- Consultants, PMCs, design engineers and Authority Engineers do not buy, but they must approve GFRP for a project first. Treat them as influencers and keep them warm.
- Students, researchers and people asking for free samples are not buyers.
- Main regions: Maharashtra and Karnataka.

## How a sale happens (our stages)
1. **New**: an enquiry came in (Facebook or Instagram ad form, website, WhatsApp, IndiaMART, referral, phone, walk-in). Call within 30 minutes.
2. **Talking** (contacted): we spoke and understood the project, place and quantity.
3. **Quote sent**: quotation PDF sent on WhatsApp. Follow up on day 3, day 7 and day 12. Most decisions come in 10 to 15 days; a quote older than 15 days is going cold.
4. **Not now**: the customer asked us to come back on a date.
5. **Won**: purchase order received. The order goes to the factory and despatch.
6. **Lost**: always record why.
Infra and government projects can take 3 to 18 months because the design has to approve GFRP first.

## After the order
Order (new) → in production → ready → despatched → delivered. Each despatch has batch numbers, a vehicle and proof of delivery. Every batch can carry a test certificate. Invoice after despatch, then collect the payment. Contractors often take 60 to 180 days to pay, so promised payment dates matter.

## Team
- **Amol K Patil**, owner. Sees everything.
- **Sales**: Vilas Dhadam, Shailesh Adhalage, Mohsin Jamadar, Swapnil Desai. Each owns their leads from first call to order. Unassigned new leads can be claimed by any salesperson.
- Roles in the app: owner, sales, despatch, factory.

## Goals and daily rhythm
- Every new lead called within 30 minutes.
- 40 calls a day per salesperson. Points: call 1, connected 2, quote sent 10, order won 50.
- Every salesperson sends a day report before leaving, with a reason for each missed follow-up.
- Monthly sales and collection targets: not set yet.

## Rules of thumb
- A buyer with a project, a place and a quantity is a hot lead.
- Questions about test certificates, delivery date, bending schedules or the steel comparison are buying signals.
- "Steel is cheaper" is the usual objection. Answer with no rust, a quarter of the weight, life-cycle cost and the MoRTH circular and IRC:137, not with a discount.
- Discounts and credit terms: the owner decides.

## Words we use
- "Talking" = contacted. "Not now" = asked us to come back later.
- "PO" = the customer's purchase order. "BBS" = bar bending schedule.
- "Promise" = the date a customer promised to pay an invoice.
- "Day report" = the salesperson's end-of-day report.

## How the Brain should answer
- For the owner, money first: what came in, what is owed, what is stuck, then sales.
- For a salesperson: who to call next and why.
- When asked what to do, rank actions by rupees at stake and urgency, and name who should do each.
$profile$)
on conflict (id) do nothing;
