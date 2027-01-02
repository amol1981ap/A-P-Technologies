-- The outside bar purchase limit is per calendar month (by order date), not per order.
-- Cancelled purchase orders do not count.

comment on column public.company_settings.bar_purchase_limit_kg is
  'Most kg of finished bars this business may buy from outside in one calendar month. Null: this business does not buy bars.';

create or replace function public.guard_bar_purchase()
returns trigger
language plpgsql
set search_path = ''
as $$
declare v_company smallint; v_date date; v_limit numeric; v_kg numeric;
begin
  if new.product_id is null then return null; end if;
  select po.company_id, po.order_date into v_company, v_date from public.purchase_orders po where po.id = new.po_id;
  select c.bar_purchase_limit_kg into v_limit from public.company_settings c where c.id = v_company;
  if v_limit is null then
    raise exception 'Finished bars can only be bought on the Mangaon (A P Technologies) account.';
  end if;
  select coalesce(sum(i.qty), 0) into v_kg
  from public.purchase_order_items i
  join public.purchase_orders po on po.id = i.po_id
  where i.product_id is not null
    and po.company_id = v_company
    and po.status <> 'cancelled'
    and date_trunc('month', po.order_date) = date_trunc('month', v_date);
  if v_kg > v_limit then
    raise exception 'Bars bought from outside are limited to % kg a month. This month would reach % kg.', v_limit, v_kg;
  end if;
  return null;
end $$;
