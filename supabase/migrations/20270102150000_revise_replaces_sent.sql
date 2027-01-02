-- Revising a sent quote marks the old one as replaced, so follow-ups stop on it.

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

  -- A sent quote is replaced by its revision, so only the new one gets follow-ups.
  if q.status = 'sent' then
    update public.quotes set status = 'expired', closed_reason = 'Replaced by ' || root.number || '-R' || v_rev where id = q.id;
  end if;

  return v_id;
end $$;

revoke execute on function public.revise_quote(uuid) from public, anon;
grant execute on function public.revise_quote(uuid) to authenticated;
