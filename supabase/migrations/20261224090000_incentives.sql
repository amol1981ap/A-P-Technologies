-- Monthly incentive sheet (owner only).
--
-- Sales: a % of the pre-GST share of every payment received in the month, credited to the person
-- the lead was assigned to (else whoever made the quote, else the order). Half rate when any line was
-- sold below the list rate in force on the order date; an extra % on a customer's first order;
-- a quarterly bonus when the quarter's collections cross a target; petrol per km.
-- Factory: one monthly target in good metres from Today's production. The bonus is paid only if the
-- target is hit, scrap is under the limit, and the owner has not marked a safety incident or a batch
-- that failed through a process mistake. Extra when scrap is under the lower limit.
-- Attendance: pro rata on days present; nothing above the late-arrival limit.
-- Quality and despatch: a fixed bonus when the owner ticks that the month's condition was met.

create table public.incentive_settings (
  id smallint primary key default 1 check (id = 1),
  sales_pct numeric(5,2) not null default 1 check (sales_pct between 0 and 20),
  discount_pct numeric(5,2) not null default 0.5 check (discount_pct between 0 and 20),
  new_customer_pct numeric(5,2) not null default 0.5 check (new_customer_pct between 0 and 20),
  quarter_target numeric(14,2) not null default 1500000 check (quarter_target >= 0),
  quarter_bonus numeric(10,2) not null default 5000 check (quarter_bonus >= 0),
  petrol_per_km numeric(6,2) not null default 3 check (petrol_per_km >= 0),
  default_target_m numeric(12,2) not null default 0 check (default_target_m >= 0),
  scrap_max_pct numeric(5,2) not null default 3 check (scrap_max_pct between 0 and 100),
  scrap_extra_pct numeric(5,2) not null default 2 check (scrap_extra_pct between 0 and 100),
  full_days numeric(4,1) not null default 24 check (full_days > 0 and full_days <= 31),
  late_limit smallint not null default 3 check (late_limit >= 0),
  operator_base numeric(10,2) not null default 1000 check (operator_base >= 0),
  operator_extra numeric(10,2) not null default 500 check (operator_extra >= 0),
  supervisor_base numeric(10,2) not null default 2000 check (supervisor_base >= 0),
  supervisor_extra numeric(10,2) not null default 1000 check (supervisor_extra >= 0),
  quality_bonus numeric(10,2) not null default 1000 check (quality_bonus >= 0),
  despatch_bonus numeric(10,2) not null default 1000 check (despatch_bonus >= 0),
  updated_at timestamptz not null default now()
);
insert into public.incentive_settings (id) values (1);

create table public.incentive_staff (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('sales', 'operator', 'supervisor', 'quality', 'despatch')),
  updated_at timestamptz not null default now()
);

create table public.incentive_months (
  month date primary key check (extract(day from month) = 1),
  target_m numeric(12,2) check (target_m >= 0),
  safety_incident boolean not null default false,
  process_fail boolean not null default false,
  note text not null default '' check (length(note) <= 1000),
  updated_at timestamptz not null default now()
);

create table public.incentive_entries (
  month date not null check (extract(day from month) = 1),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  days_present numeric(4,1) check (days_present between 0 and 31),
  late_count smallint check (late_count between 0 and 31),
  km numeric(8,1) check (km between 0 and 20000),
  ok boolean not null default false,
  adjustment numeric(10,2) not null default 0 check (adjustment between -100000 and 100000),
  note text not null default '' check (length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (month, profile_id)
);
create index incentive_entries_profile on public.incentive_entries(profile_id);

alter table public.incentive_settings enable row level security;
alter table public.incentive_staff enable row level security;
alter table public.incentive_months enable row level security;
alter table public.incentive_entries enable row level security;

create policy "owner reads incentive rules" on public.incentive_settings for select to authenticated using (private.is_owner());
create policy "owner changes incentive rules" on public.incentive_settings for update to authenticated
  using (private.is_owner()) with check (private.is_owner());

create policy "owner manages incentive staff" on public.incentive_staff for all to authenticated
  using (private.is_owner()) with check (private.is_owner());
create policy "owner manages incentive months" on public.incentive_months for all to authenticated
  using (private.is_owner()) with check (private.is_owner());
create policy "owner manages incentive entries" on public.incentive_entries for all to authenticated
  using (private.is_owner()) with check (private.is_owner());

revoke all on public.incentive_settings, public.incentive_staff, public.incentive_months, public.incentive_entries from anon;

-- ───────── The sheet ─────────

create or replace function private.incentive_sheet(p_month date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  m date := date_trunc('month', p_month)::date;
  m_end date := (date_trunc('month', p_month) + interval '1 month')::date;
  q_start date := date_trunc('quarter', p_month)::date;
  is_q_end boolean := extract(month from p_month)::int in (3, 6, 9, 12);
  s public.incentive_settings;
  mo public.incentive_months;
  good numeric; scrap numeric; scrap_pct numeric; target numeric;
  hit boolean; gate boolean; extra boolean;
  out jsonb;
begin
  if not private.is_owner() then raise exception 'Only the owner can see incentives'; end if;
  select * into s from public.incentive_settings where id = 1;
  select * into mo from public.incentive_months where month = m;

  select coalesce(sum(good_m), 0), coalesce(sum(scrap_m), 0) into good, scrap
  from public.production_entries where entry_date >= m and entry_date < m_end;
  scrap_pct := case when good + scrap > 0 then round(100 * scrap / (good + scrap), 2) end;
  target := coalesce(mo.target_m, nullif(s.default_target_m, 0));
  hit := target is not null and good >= target;
  gate := hit and coalesce(scrap_pct, 0) < s.scrap_max_pct
    and not coalesce(mo.safety_incident, false) and not coalesce(mo.process_fail, false);
  extra := gate and coalesce(scrap_pct, 0) < s.scrap_extra_pct;

  with pay as (
    -- Every payment in the quarter so far, with who gets the credit and how it is paid.
    select p.id, p.received_on, p.amount, i.number as invoice_no, pa.name as party,
      round(p.amount * coalesce(i.taxable_value / nullif(i.total, 0), 1), 2) as pre_gst,
      coalesce(l.assigned_to, q.created_by, o.created_by) as seller,
      o.id is not null and not exists (
        select 1 from public.orders o2
        where o2.party_id = o.party_id and o2.stage <> 'cancelled' and o2.created_at < o.created_at
      ) as first_order,
      exists (
        select 1 from public.order_items oi
        where oi.order_id = o.id and oi.rate_per_kg < (
          select r.rate_per_kg from public.rates r
          where r.product_id = oi.product_id and r.effective_from <= o.created_at::date
          order by r.effective_from desc, r.created_at desc limit 1)
      ) as discounted
    from public.payments p
    join public.invoices i on i.id = p.invoice_id
    left join public.parties pa on pa.id = p.party_id
    left join public.orders o on o.id = i.order_id
    left join public.quotes q on q.id = o.quote_id
    left join public.leads l on l.id = q.lead_id
    where p.received_on >= q_start and p.received_on < m_end
  ),
  pay_m as (
    select pay.*,
      round(pre_gst * (case when discounted then s.discount_pct else s.sales_pct end) / 100
        + case when first_order then pre_gst * s.new_customer_pct / 100 else 0 end, 2) as earned
    from pay where received_on >= m
  ),
  staff as (
    select pr.id, pr.full_name, st.kind, e.days_present, e.late_count, e.km, coalesce(e.ok, false) as ok,
      coalesce(e.adjustment, 0) as adjustment, coalesce(e.note, '') as note,
      case
        when st.kind = 'sales' then 1
        when e.days_present is null then null
        when coalesce(e.late_count, 0) > s.late_limit then 0
        else least(1, e.days_present / s.full_days)
      end as factor
    from public.incentive_staff st
    join public.profiles pr on pr.id = st.profile_id
    left join public.incentive_entries e on e.profile_id = st.profile_id and e.month = m
  ),
  calc as (
    select st.*,
      case st.kind
        when 'sales' then coalesce((select sum(earned) from pay_m where seller = st.id), 0)
        when 'operator' then case when gate then s.operator_base + case when extra then s.operator_extra else 0 end else 0 end
        when 'supervisor' then case when gate then s.supervisor_base + case when extra then s.supervisor_extra else 0 end else 0 end
        when 'quality' then case when st.ok then s.quality_bonus else 0 end
        when 'despatch' then case when st.ok then s.despatch_bonus else 0 end
      end as earned_raw,
      case when st.kind = 'sales' and is_q_end
        and coalesce((select sum(pre_gst) from pay where seller = st.id), 0) >= s.quarter_target and s.quarter_target > 0
        then s.quarter_bonus else 0 end as quarter,
      case when st.kind = 'sales' then round(coalesce(st.km, 0) * s.petrol_per_km, 2) else 0 end as petrol,
      coalesce((select sum(pre_gst) from pay_m where seller = st.id), 0) as collected,
      coalesce((select sum(pre_gst) from pay where seller = st.id), 0) as collected_q
    from staff st
  ),
  people as (
    select c.*, round(coalesce(c.earned_raw * c.factor, 0)) as earned,
      round(coalesce(c.earned_raw * c.factor, 0) + c.quarter + c.petrol + c.adjustment) as total
    from calc c
  )
  select jsonb_build_object(
    'month', m,
    'settings', to_jsonb(s) - 'id' - 'updated_at',
    'factory', jsonb_build_object(
      'good_m', good, 'scrap_m', scrap, 'scrap_pct', scrap_pct, 'target_m', target,
      'target_set', mo.target_m is not null,
      'hit', hit, 'gate', gate, 'extra', extra,
      'safety_incident', coalesce(mo.safety_incident, false), 'process_fail', coalesce(mo.process_fail, false),
      'note', coalesce(mo.note, '')),
    'quarter_end', is_q_end,
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', p.id, 'name', p.full_name, 'kind', p.kind,
        'days_present', p.days_present, 'late_count', p.late_count, 'km', p.km, 'ok', p.ok,
        'adjustment', p.adjustment, 'note', p.note, 'factor', p.factor,
        'earned', p.earned, 'quarter', p.quarter, 'petrol', p.petrol, 'total', p.total,
        'collected', p.collected, 'collected_q', p.collected_q,
        'lines', case when p.kind = 'sales' then coalesce((
          select jsonb_agg(jsonb_build_object(
            'invoice_no', pm.invoice_no, 'party', pm.party, 'received_on', pm.received_on,
            'pre_gst', pm.pre_gst, 'discounted', pm.discounted, 'first_order', pm.first_order, 'earned', pm.earned)
            order by pm.received_on)
          from pay_m pm where pm.seller = p.id), '[]'::jsonb) end)
        order by array_position(array['sales','supervisor','operator','quality','despatch'], p.kind), p.full_name)
      from people p), '[]'::jsonb),
    'total', coalesce((select sum(total) from people), 0),
    'unattributed', coalesce((
      select sum(pre_gst) from pay_m
      where seller is null or seller not in (select profile_id from public.incentive_staff where kind = 'sales')), 0),
    'unassigned', coalesce((
      select jsonb_agg(jsonb_build_object('profile_id', pr.id, 'name', pr.full_name, 'role', pr.role) order by pr.full_name)
      from public.profiles pr
      where pr.active and pr.role <> 'owner'
        and not exists (select 1 from public.incentive_staff st where st.profile_id = pr.id)), '[]'::jsonb)
  ) into out;
  return out;
end $$;

revoke all on function private.incentive_sheet(date) from public, anon;
grant execute on function private.incentive_sheet(date) to authenticated;

create or replace function public.incentive_sheet(p_month date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.incentive_sheet(p_month);
$$;
revoke all on function public.incentive_sheet(date) from public, anon;
grant execute on function public.incentive_sheet(date) to authenticated;
