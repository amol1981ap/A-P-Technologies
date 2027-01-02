-- Two billing businesses in one Control Centre.
--   1 = A P Technovation Private Limited (Panvel): orders above the limit.
--   2 = A P Technologies (proprietorship, Mangaon): consulting and orders up to the limit.
-- Row 1 keeps the shared settings (brand, overhead, WhatsApp reply, the limit).
-- Row 2 holds only what prints on its own documents.

alter table public.company_settings drop constraint company_settings_id_check;
alter table public.company_settings add constraint company_settings_id_check check (id in (1, 2));

alter table public.company_settings
  add column if not exists short_name text,
  add column if not exists invoice_prefix text,
  add column if not exists small_order_limit numeric(12, 2);

alter table public.company_settings
  add constraint company_settings_invoice_prefix_check
    check (invoice_prefix is null or invoice_prefix ~ '^[A-Z0-9]{1,8}$'),
  add constraint company_settings_small_order_limit_check
    check (small_order_limit is null or small_order_limit >= 0);

comment on column public.company_settings.short_name is 'Name on the Bill from switch, for example "Panvel" or "Mangaon".';
comment on column public.company_settings.invoice_prefix is 'Start of each invoice number, for example APTN gives APTN/26-27/0001.';
comment on column public.company_settings.small_order_limit is 'Row 1 only. Orders up to this total (with GST) are suggested for business 2.';

update public.company_settings
   set short_name = coalesce(short_name, 'Panvel'),
       invoice_prefix = coalesce(invoice_prefix, 'APTN'),
       small_order_limit = coalesce(small_order_limit, 500000)
 where id = 1;

insert into public.company_settings
  (id, name, brand_name, short_name, invoice_prefix, gstin, state, state_code, city,
   office_address, works_address, address, phone, whatsapp, email, quote_terms)
select 2, 'A P Technologies', 'A P Technologies', 'Mangaon', 'APT', '27APNPP5286R1ZN', 'Maharashtra', '27', 'Kolhapur',
       'A708, Anantpuram Residence, Bapat Camp, Kolhapur 416005',
       'A/p. Mangaon, Tal-Hatkanagale, Dist-Kolhapur 416118',
       'A/p. Mangaon, Tal-Hatkanagale, Dist-Kolhapur 416118',
       c.phone, c.whatsapp, c.email, c.quote_terms
  from public.company_settings c where c.id = 1
on conflict (id) do nothing;

-- Which business a quote, order and invoice belongs to.
alter table public.quotes add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.orders add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.invoices add column if not exists company_id smallint not null default 1 references public.company_settings (id);
create index if not exists quotes_company_idx on public.quotes (company_id);
create index if not exists orders_company_idx on public.orders (company_id);
create index if not exists invoices_company_idx on public.invoices (company_id, invoice_date);

-- Each business has its own number series per financial year.
alter table public.invoice_counters add column if not exists company_id smallint not null default 1 references public.company_settings (id);
alter table public.invoice_counters drop constraint invoice_counters_pkey;
alter table public.invoice_counters add primary key (company_id, fy);

-- An invoice always bills from the same business as its order.
create or replace function public.invoice_company_from_order()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.order_id is not null then
    select o.company_id into new.company_id from public.orders o where o.id = new.order_id;
  end if;
  return new;
end $$;

create trigger invoices_company before insert on public.invoices
  for each row execute function public.invoice_company_from_order();

-- Once an order has an invoice that is not cancelled, its business is fixed.
create or replace function public.guard_order_company()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.company_id is distinct from old.company_id
     and exists (select 1 from public.invoices i where i.order_id = new.id and i.status <> 'cancelled') then
    raise exception 'This order already has an invoice. Cancel it before changing the billing business.';
  end if;
  return new;
end $$;

create trigger orders_company_guard before update on public.orders
  for each row execute function public.guard_order_company();

-- Numbers an invoice when it is issued, and freezes it afterwards.
create or replace function public.guard_invoice()
returns trigger language plpgsql set search_path = '' as $$
declare v_fy text; v_year int; v_n int; v_prefix text;
begin
  if tg_op = 'UPDATE' and old.status = 'issued' then
    if new.number is distinct from old.number or new.party_id is distinct from old.party_id
       or new.company_id is distinct from old.company_id
       or new.invoice_date is distinct from old.invoice_date or new.taxable_value is distinct from old.taxable_value
       or new.cgst is distinct from old.cgst or new.sgst is distinct from old.sgst or new.igst is distinct from old.igst
       or new.total is distinct from old.total or new.round_off is distinct from old.round_off then
      raise exception 'An issued invoice cannot be changed. Cancel it and raise a new one.';
    end if;
    if new.status = 'draft' then
      raise exception 'An issued invoice cannot go back to draft.';
    end if;
  end if;
  if new.status = 'cancelled' and exists (select 1 from public.payments where invoice_id = new.id) then
    raise exception 'This invoice has payments recorded. It cannot be cancelled.';
  end if;
  if new.status = 'issued' and new.number is null and (tg_op = 'INSERT' or old.status is distinct from 'issued') then
    select coalesce(c.invoice_prefix, 'INV') into v_prefix from public.company_settings c where c.id = new.company_id;
    if (select c.gstin from public.company_settings c where c.id = new.company_id) is null then
      raise exception 'Add the GSTIN for this business in More › Company details first.';
    end if;
    v_year := extract(year from new.invoice_date)::int;
    if extract(month from new.invoice_date) < 4 then v_year := v_year - 1; end if;
    v_fy := lpad((v_year % 100)::text, 2, '0') || '-' || lpad(((v_year + 1) % 100)::text, 2, '0');
    insert into public.invoice_counters as c (company_id, fy, last_no) values (new.company_id, v_fy, 1)
      on conflict (company_id, fy) do update set last_no = c.last_no + 1
      returning last_no into v_n;
    new.number := v_prefix || '/' || v_fy || '/' || lpad(v_n::text, 4, '0');
  end if;
  return new;
end $$;

revoke execute on function public.guard_invoice(), public.invoice_company_from_order(), public.guard_order_company()
  from public, anon, authenticated;
