-- Phase 2 of two businesses: stock per unit, transfers between the businesses, consulting invoices.
-- A unit is the business that owns it: 1 = Khanav works (A P Technovation), 2 = Mangaon works (A P Technologies).

-- ───────────── Which unit made, bought, used or sent something ─────────────
alter table public.production_entries add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.raw_material_movements add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.purchase_orders add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.despatches add column if not exists company_id smallint not null default 1 references public.company_settings (id);
create index if not exists production_entries_company_idx on public.production_entries (company_id, product_id);
create index if not exists rm_movements_company_idx on public.raw_material_movements (company_id, material_id);
create index if not exists purchase_orders_company_idx on public.purchase_orders (company_id);
create index if not exists despatches_company_idx on public.despatches (company_id);

-- One production entry per unit, day and product.
alter table public.production_entries drop constraint if exists production_entries_entry_date_product_id_key;
drop index if exists public.production_entries_entry_date_product_id_key;
alter table public.production_entries add constraint production_entries_unit_day_product_key unique (company_id, entry_date, product_id);

-- Mangaon batches end in -M, so a certificate shows where the bars were made.
create or replace function public.set_batch_no()
returns trigger language plpgsql set search_path = '' as $$
declare p record;
begin
  select diameter_mm, surface, shape into p from public.products where id = new.product_id;
  new.batch_no := to_char(new.entry_date, 'YYMMDD') || '-' || p.diameter_mm
    || case p.surface when 'sand_coated' then 'S' else 'R' end
    || case p.shape when 'bent_up' then 'B' else '' end
    || case when new.company_id = 2 then '-M' else '' end;
  return new;
end $$;

drop trigger if exists production_batch_no on public.production_entries;
create trigger production_batch_no before insert or update of entry_date, product_id, company_id on public.production_entries
  for each row execute function public.set_batch_no();

-- Resin and roving used come out of the same unit's stock.
create or replace function public.sync_production_usage()
returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.raw_material_movements where production_entry_id = new.id;
  insert into public.raw_material_movements (material_id, qty, kind, movement_date, production_entry_id, note, company_id)
  select m.id, -u.qty, 'usage', new.entry_date, new.id, 'Batch ' || new.batch_no, new.company_id
  from (values ('Resin', new.resin_kg), ('Glass fibre roving', new.roving_kg)) as u(name, qty)
  join public.raw_materials m on m.name = u.name
  where u.qty is not null and u.qty > 0;
  return new;
end $$;

-- Goods received on a purchase order go into that business's unit.
create or replace function public.receive_purchase_order()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'received' and old.status is distinct from 'received' then
    insert into public.raw_material_movements (material_id, qty, kind, movement_date, note, company_id)
    select material_id, qty, 'receipt', new.received_on, new.number || ' · ' || coalesce(new.supplier_bill_no, ''), new.company_id
    from public.purchase_order_items where po_id = new.id;
  end if;
  return new;
end $$;

-- A received purchase order keeps its business.
create or replace function public.guard_po_company()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'received' and new.company_id is distinct from old.company_id then
    raise exception 'A received purchase order cannot move to the other business.';
  end if;
  return new;
end $$;
create trigger purchase_orders_company_guard before update on public.purchase_orders
  for each row execute function public.guard_po_company();

-- A despatch leaves from the unit of the business that bills the order.
create or replace function public.despatch_company_from_order()
returns trigger language plpgsql set search_path = '' as $$
begin
  select o.company_id into new.company_id from public.orders o where o.id = new.order_id;
  return new;
end $$;
create trigger despatches_company before insert on public.despatches
  for each row execute function public.despatch_company_from_order();

-- ───────────── Transfers between the two businesses ─────────────
-- Bars moved from one business to the other are a sale, so each transfer carries a GST invoice.
create sequence if not exists public.stock_transfer_seq;
create table public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('TR-' || lpad(nextval('public.stock_transfer_seq')::text, 4, '0')),
  transfer_date date not null default current_date,
  from_company smallint not null references public.company_settings (id),
  to_company smallint not null references public.company_settings (id),
  invoice_id uuid references public.invoices (id) on delete restrict,
  vehicle_no text,
  note text,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (from_company <> to_company)
);
create index stock_transfers_invoice_idx on public.stock_transfers (invoice_id);
create index stock_transfers_created_by_idx on public.stock_transfers (created_by);

create table public.stock_transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.stock_transfers (id) on delete cascade,
  product_id uuid not null references public.products (id),
  metres numeric(12, 2) not null check (metres > 0)
);
create index stock_transfer_items_transfer_idx on public.stock_transfer_items (transfer_id);
create index stock_transfer_items_product_idx on public.stock_transfer_items (product_id);

alter table public.stock_transfers enable row level security;
alter table public.stock_transfer_items enable row level security;
create policy "members read transfers" on public.stock_transfers for select to authenticated using (private.is_member());
create policy "owner adds transfers" on public.stock_transfers for insert to authenticated with check (private.is_owner());
create policy "owner links transfer invoice" on public.stock_transfers for update to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "owner removes transfers" on public.stock_transfers for delete to authenticated using (private.is_owner() and invoice_id is null);
create policy "members read transfer items" on public.stock_transfer_items for select to authenticated using (private.is_member());
create policy "owner adds transfer items" on public.stock_transfer_items for insert to authenticated with check (private.is_owner());

-- A transfer with an issued invoice cannot be changed.
create or replace function public.guard_stock_transfer()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.invoice_id is not null and (new.invoice_id is distinct from old.invoice_id or new.from_company is distinct from old.from_company
     or new.to_company is distinct from old.to_company or new.transfer_date is distinct from old.transfer_date) then
    raise exception 'This transfer already has its invoice and cannot be changed.';
  end if;
  return new;
end $$;
create trigger stock_transfers_guard before update on public.stock_transfers
  for each row execute function public.guard_stock_transfer();

-- ───────────── Stock per unit ─────────────
create view public.finished_stock_by_unit with (security_invoker = true) as
with moves as (
  select company_id, product_id, good_m as m from public.production_entries
  union all
  select d.company_id, i.product_id, -i.metres from public.despatch_items i join public.despatches d on d.id = i.despatch_id
  union all
  select t.from_company, i.product_id, -i.metres from public.stock_transfer_items i join public.stock_transfers t on t.id = i.transfer_id
  union all
  select t.to_company, i.product_id, i.metres from public.stock_transfer_items i join public.stock_transfers t on t.id = i.transfer_id
)
select c.id as company_id, p.id as product_id, coalesce(sum(mv.m), 0) as on_hand_m
from public.company_settings c
cross join public.products p
left join moves mv on mv.company_id = c.id and mv.product_id = p.id
group by c.id, p.id;

create view public.raw_material_stock_by_unit with (security_invoker = true) as
select c.id as company_id, m.id as material_id, m.name, m.unit, m.sort,
       coalesce(sum(mv.qty), 0) as on_hand,
       coalesce(-sum(mv.qty) filter (where mv.kind = 'usage' and mv.movement_date > current_date - 14), 0) / 14.0 as avg_daily_use
from public.company_settings c
cross join public.raw_materials m
left join public.raw_material_movements mv on mv.material_id = m.id and mv.company_id = c.id
group by c.id, m.id, m.name, m.unit, m.sort;

-- ───────────── Consulting and other service lines ─────────────
-- A service line keeps quantity in metres and kg (kg_per_m = 1) so totals work the same; SAC goes in hsn_code.
alter table public.invoice_items add column if not exists line_kind text not null default 'goods' check (line_kind in ('goods', 'service'));
alter table public.invoice_items add column if not exists unit text;
comment on column public.invoice_items.line_kind is 'goods = rebar by kg; service = consulting or other service, quantity x rate, SAC in hsn_code.';

revoke execute on function public.set_batch_no(), public.sync_production_usage(), public.receive_purchase_order(),
  public.guard_po_company(), public.despatch_company_from_order(), public.guard_stock_transfer()
  from public, anon, authenticated;
