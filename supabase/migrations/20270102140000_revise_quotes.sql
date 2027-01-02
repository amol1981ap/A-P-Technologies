-- Revise a closed quote: make an editable copy (Q-0042-R1, R2, ...) and keep the original for the record.

alter table public.quotes
  add column if not exists revision_of uuid references public.quotes (id) on delete set null,
  add column if not exists revision smallint not null default 0;
create index if not exists quotes_revision_of_idx on public.quotes (revision_of);

-- The copy keeps the original's rates. Only the copy function may insert priced lines for a salesperson.
create or replace function public.guard_price()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or private.is_owner() then return new; end if;
  if tg_op = 'INSERT' and current_setting('app.quote_copy', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' and (new.rate_per_kg is not null or new.gst_percent is not null) then
    raise exception 'Only the owner can set a rate or GST';
  end if;
  if tg_op = 'UPDATE' and (new.rate_per_kg is distinct from old.rate_per_kg or new.gst_percent is distinct from old.gst_percent) then
    raise exception 'Only the owner can change a rate or GST';
  end if;
  return new;
end $$;

create or replace function public.revise_quote(p_quote uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare q public.quotes; root public.quotes; v_rev smallint; v_id uuid;
begin
  if not private.has_role(array['owner', 'sales']::public.app_role[]) then
    raise exception 'Only sales or the owner can revise a quote.';
  end if;
  select * into q from public.quotes where id = p_quote;
  if q.id is null or not private.quote_visible(q.created_by, q.lead_id) then
    raise exception 'Quote not found.';
  end if;
  if q.status = 'draft' then
    raise exception 'This quote is still a draft. Edit it directly.';
  end if;

  -- All revisions hang off the first quote, so numbers run R1, R2, R3.
  select * into root from public.quotes where id = coalesce(q.revision_of, q.id);
  select coalesce(max(revision), 0) + 1 into v_rev from public.quotes where revision_of = root.id;

  insert into public.quotes (number, lead_id, party_id, status, terms, notes, company_id, revision_of, revision, created_by)
  values (root.number || '-R' || v_rev, q.lead_id, q.party_id, 'draft', q.terms, q.notes, q.company_id, root.id, v_rev, (select auth.uid()))
  returning id into v_id;

  perform set_config('app.quote_copy', 'on', true);
  insert into public.quote_items (quote_id, product_id, metres, rate_per_kg, gst_percent, kg_per_m)
  select v_id, i.product_id, i.metres, i.rate_per_kg, i.gst_percent, i.kg_per_m from public.quote_items i where i.quote_id = q.id;
  perform set_config('app.quote_copy', 'off', true);

  return v_id;
end $$;

revoke execute on function public.revise_quote(uuid) from public, anon;
grant execute on function public.revise_quote(uuid) to authenticated;
