-- Mangaon (A P Technologies) may buy finished bars from an outside supplier when Panvel has none,
-- up to 5 tonnes a purchase order. Received bars go straight into Mangaon stock.

alter table public.company_settings
  add column if not exists bar_purchase_limit_kg numeric check (bar_purchase_limit_kg is null or bar_purchase_limit_kg > 0);
comment on column public.company_settings.bar_purchase_limit_kg is
  'Most kg of finished bars one purchase order may buy from outside. Null: this business does not buy bars.';
update public.company_settings set bar_purchase_limit_kg = 5000 where id = 2 and bar_purchase_limit_kg is null;

-- A purchase line is either raw material or a finished bar. For bars, qty is kg and metres is worked out on entry.
alter table public.purchase_order_items
  alter column material_id drop not null,
  add column if not exists product_id uuid references public.products (id),
  add column if not exists metres numeric;
alter table public.purchase_order_items drop constraint if exists purchase_order_items_one_kind;
alter table public.purchase_order_items
  add constraint purchase_order_items_one_kind check ((material_id is null) <> (product_id is null));
create index if not exists purchase_order_items_product_idx on public.purchase_order_items (product_id);

create or replace function public.bar_line_metres()
returns trigger
language plpgsql
set search_path = ''
as $$
declare v_kg numeric;
begin
  if new.product_id is null then
    new.metres := null;
    return new;
  end if;
  select kg_per_m into v_kg from public.products where id = new.product_id;
  if coalesce(v_kg, 0) <= 0 then
    raise exception 'Set the kg per metre for this bar in More › Products & rates first.';
  end if;
  new.metres := round(new.qty / v_kg, 2);
  return new;
end $$;

drop trigger if exists purchase_order_items_bar_metres on public.purchase_order_items;
create trigger purchase_order_items_bar_metres
  before insert or update of qty, product_id on public.purchase_order_items
  for each row execute function public.bar_line_metres();

-- Only a business with a limit may buy bars, and one order stays within it.
create or replace function public.guard_bar_purchase()
returns trigger
language plpgsql
set search_path = ''
as $$
declare v_company smallint; v_limit numeric; v_kg numeric;
begin
  if new.product_id is null then return null; end if;
  select po.company_id into v_company from public.purchase_orders po where po.id = new.po_id;
  select c.bar_purchase_limit_kg into v_limit from public.company_settings c where c.id = v_company;
  if v_limit is null then
    raise exception 'Finished bars can only be bought on the Mangaon (A P Technologies) account.';
  end if;
  select coalesce(sum(qty), 0) into v_kg from public.purchase_order_items where po_id = new.po_id and product_id is not null;
  if v_kg > v_limit then
    raise exception 'One order can buy at most % kg of bars from outside. This order has % kg.', v_limit, v_kg;
  end if;
  return null;
end $$;

drop trigger if exists purchase_order_items_bar_guard on public.purchase_order_items;
create trigger purchase_order_items_bar_guard
  after insert or update on public.purchase_order_items
  for each row execute function public.guard_bar_purchase();

-- Bars received from a supplier. Readable by the whole team (stock), written only when a purchase order is received.
create table if not exists public.bar_receipts (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders (id) on delete cascade,
  company_id smallint not null references public.company_settings (id),
  product_id uuid not null references public.products (id),
  metres numeric not null check (metres > 0),
  kg numeric not null check (kg > 0),
  received_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists bar_receipts_product_idx on public.bar_receipts (company_id, product_id);
alter table public.bar_receipts enable row level security;
drop policy if exists "members read bar receipts" on public.bar_receipts;
create policy "members read bar receipts" on public.bar_receipts for select to authenticated using (private.is_member());
grant select on public.bar_receipts to authenticated;

create or replace function public.receive_purchase_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'received' and old.status is distinct from 'received' then
    insert into public.raw_material_movements (material_id, qty, kind, movement_date, note, company_id)
    select material_id, qty, 'receipt', new.received_on, new.number || ' · ' || coalesce(new.supplier_bill_no, ''), new.company_id
    from public.purchase_order_items where po_id = new.id and material_id is not null;

    insert into public.bar_receipts (po_id, company_id, product_id, metres, kg, received_on)
    select new.id, new.company_id, product_id, metres, qty, coalesce(new.received_on, current_date)
    from public.purchase_order_items where po_id = new.id and product_id is not null;
  end if;
  return new;
end $$;
revoke execute on function public.receive_purchase_order() from public, anon, authenticated;

-- Stock counts bought bars.
create or replace view public.finished_stock_by_unit with (security_invoker = true) as
with moves as (
  select company_id, product_id, good_m as m from public.production_entries
  union all
  select d.company_id, i.product_id, -i.metres from public.despatch_items i join public.despatches d on d.id = i.despatch_id
  union all
  select t.from_company, i.product_id, -i.metres from public.stock_transfer_items i join public.stock_transfers t on t.id = i.transfer_id
  union all
  select t.to_company, i.product_id, i.metres from public.stock_transfer_items i join public.stock_transfers t on t.id = i.transfer_id
  union all
  select company_id, product_id, metres from public.bar_receipts
)
select c.id as company_id, p.id as product_id, coalesce(sum(mv.m), 0) as on_hand_m
from public.company_settings c
cross join public.products p
left join moves mv on mv.company_id = c.id and mv.product_id = p.id
group by c.id, p.id;

create or replace view public.finished_stock with (security_invoker = true) as
select p.id as product_id,
  coalesce(pr.produced, 0) + coalesce(b.bought, 0) as produced_m,
  coalesce(d.despatched, 0) as despatched_m,
  coalesce(pr.produced, 0) + coalesce(b.bought, 0) - coalesce(d.despatched, 0) as on_hand_m,
  p.reorder_level_m
from public.products p
left join (select product_id, sum(good_m) as produced from public.production_entries group by product_id) pr on pr.product_id = p.id
left join (select product_id, sum(metres) as bought from public.bar_receipts group by product_id) b on b.product_id = p.id
left join (select product_id, sum(metres) as despatched from public.despatch_items group by product_id) d on d.product_id = p.id;

-- Average material cost ignores bar lines.
create or replace view public.material_cost with (security_invoker = true) as
select i.material_id, sum(i.qty) as qty_received, sum(i.qty * i.rate) / nullif(sum(i.qty), 0) as avg_rate
from public.purchase_order_items i
join public.purchase_orders p on p.id = i.po_id and p.status = 'received'
where i.material_id is not null
group by i.material_id;
