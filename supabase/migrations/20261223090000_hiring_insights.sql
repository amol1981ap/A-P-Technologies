-- Hiring phase 4: insights for the owner and hiring tools for the Business Brain.
--
-- hiring_insights(position, days): one JSON with the funnel, sources, speed, who is waiting,
-- interviewer consistency and the values test, for applications created in the period.
-- Owner only (it compares interviewers). brain_hiring_queue(): open candidates and their next
-- step, read with the asker's own rights, so only the hiring team sees rows. No phones or emails.

create or replace function private.hiring_insights(p_position uuid, p_days int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  out jsonb;
begin
  if not private.is_owner() then raise exception 'Only the owner can see hiring insights'; end if;

  with apps as (
    select a.*, c.source
    from public.hiring_applications a
    join public.hiring_candidates c on c.id = a.candidate_id
    where (p_position is null or a.position_id = p_position)
      and (coalesce(p_days, 0) <= 0 or a.created_at >= now() - make_interval(days => p_days))
  ),
  hired_at as (
    select application_id, max(at) as at from public.hiring_events
    where kind = 'stage' and detail like '%→ hired%' group by application_id
  ),
  f as (
    select a.id, a.source, a.stage, a.created_at,
      v.submitted_at is not null as test_done, v.pct as test_pct, v.verdict as test_verdict,
      l1.status = 'done' as l1_done, l1.decision = 'proceed' as l1_pass, l1.started_at as l1_start, l1.finished_at as l1_end,
      l1.interviewer_id as l1_by, l1.weighted as l1_weighted, l1.decision as l1_decision,
      l2.id is not null as r2, l2.status = 'done' as r2_done, l2.decision as r2_decision, l2.finished_at as r2_end,
      o.status in ('sent', 'accepted', 'declined') as offer_sent, o.status as offer_status, o.sent_at, o.answered_at,
      a.stage = 'hired' as hired, h.at as hired_on
    from apps a
    left join public.hiring_values v on v.application_id = a.id
    left join public.hiring_l1 l1 on l1.application_id = a.id
    left join public.hiring_l2 l2 on l2.application_id = a.id
    left join public.hiring_offers o on o.application_id = a.id
    left join hired_at h on h.application_id = a.id
  )
  select jsonb_build_object(
    'total', (select count(*) from f),
    'funnel', jsonb_build_array(
      jsonb_build_object('key', 'applied', 'label', 'Applied or added', 'n', (select count(*) from f)),
      jsonb_build_object('key', 'test', 'label', 'Took the values test', 'n', (select count(*) from f where test_done)),
      jsonb_build_object('key', 'l1', 'label', 'Had the L1 call', 'n', (select count(*) from f where l1_done)),
      jsonb_build_object('key', 'l1_pass', 'label', 'Passed L1', 'n', (select count(*) from f where l1_pass)),
      jsonb_build_object('key', 'r2', 'label', 'Finished round 2', 'n', (select count(*) from f where r2_done)),
      jsonb_build_object('key', 'offer', 'label', 'Got an offer', 'n', (select count(*) from f where offer_sent)),
      jsonb_build_object('key', 'hired', 'label', 'Hired', 'n', (select count(*) from f where hired))
    ),
    'stages', coalesce((select jsonb_object_agg(stage, n) from (select stage, count(*) n from f group by stage) s), '{}'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object(
        'source', source, 'applied', applied, 'passed_l1', passed_l1, 'round2', round2, 'offers', offers, 'hired', hired,
        'pass_rate', case when calls > 0 then round(100.0 * passed_l1 / calls) end) order by hired desc, passed_l1 desc, applied desc)
      from (
        select source, count(*) applied, count(*) filter (where l1_done) calls, count(*) filter (where l1_pass) passed_l1,
          count(*) filter (where r2_done) round2, count(*) filter (where offer_sent) offers, count(*) filter (where hired) hired
        from f group by source
      ) s), '[]'::jsonb),
    'speed', jsonb_build_object(
      'to_first_call', (select round((percentile_cont(0.5) within group (order by extract(epoch from l1_start - created_at) / 86400.0))::numeric, 1) from f where l1_start is not null),
      'l1_to_r2', (select round((percentile_cont(0.5) within group (order by extract(epoch from r2_end - l1_end) / 86400.0))::numeric, 1) from f where r2_end is not null and l1_end is not null),
      'offer_answer', (select round((percentile_cont(0.5) within group (order by extract(epoch from answered_at - sent_at) / 86400.0))::numeric, 1) from f where answered_at is not null and sent_at is not null),
      'to_hire', (select round((percentile_cont(0.5) within group (order by extract(epoch from hired_on - created_at) / 86400.0))::numeric, 1) from f where hired_on is not null),
      'hired_count', (select count(*) from f where hired_on is not null)
    ),
    'waiting', jsonb_build_object(
      'call_overdue', (select count(*) from f where stage in ('new', 'values', 'l1') and not coalesce(l1_done, false) and created_at < now() - interval '2 days'),
      'call_due', (select count(*) from f where stage in ('new', 'values', 'l1') and not coalesce(l1_done, false)),
      'round2', (select count(*) from f where stage = 'l2' and not coalesce(r2_done, false)),
      'offer_to_make', (select count(*) from f where stage = 'l2' and r2_decision = 'offer' and offer_status is null),
      'offer_answer', (select count(*) from f where offer_status = 'sent'),
      'joining', (select count(*) from f where offer_status = 'accepted' and not hired)
    ),
    'interviewers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', coalesce(p.full_name, 'Former member'), 'calls', s.calls, 'avg', s.avg, 'spread', s.spread,
        'proceed_pct', s.proceed_pct, 'proceeds_checked', s.checked, 'agreed', s.agreed) order by s.calls desc)
      from (
        select l1_by, count(*) calls, round(avg(l1_weighted)::numeric, 1) avg, round(stddev_samp(l1_weighted)::numeric, 1) spread,
          round(100.0 * count(*) filter (where l1_decision = 'proceed') / count(*)) proceed_pct,
          count(*) filter (where l1_decision = 'proceed' and r2_done) checked,
          count(*) filter (where l1_decision = 'proceed' and r2_done and r2_decision = 'offer') agreed
        from f where l1_done group by l1_by
      ) s left join public.profiles p on p.id = s.l1_by), '[]'::jsonb),
    'values_test', jsonb_build_object(
      'done', (select count(*) from f where test_done),
      'avg_pct', (select round(avg(test_pct)::numeric) from f where test_done),
      'advance', (select count(*) from f where test_verdict = 'advance'),
      'borderline', (select count(*) from f where test_verdict = 'borderline'),
      'decline', (select count(*) from f where test_verdict = 'decline')
    )
  ) into out;
  return out;
end $$;
revoke execute on function private.hiring_insights(uuid, int) from public, anon;
grant execute on function private.hiring_insights(uuid, int) to authenticated;

create or replace function public.hiring_insights(p_position uuid default null, p_days int default 90)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.hiring_insights(p_position, p_days)
$$;
revoke execute on function public.hiring_insights(uuid, int) from public, anon;
grant execute on function public.hiring_insights(uuid, int) to authenticated;

-- The Brain's view of open candidates. Security invoker: the row rules decide, so only the hiring
-- team gets rows. Names and stage only; never phone, email, pay or test answers.
create or replace function public.brain_hiring_queue()
returns table (
  candidate text, position_title text, stage text, days_in_pipeline int, days_since_update int,
  next_step text, assigned_to text, l1_band text, l1_score numeric, round2_band text, round2_decision text, offer_status text, joining date
) language sql stable security invoker set search_path = '' as $$
  select c.name, p.title, a.stage,
    (current_date - (a.created_at at time zone 'Asia/Kolkata')::date)::int,
    (current_date - (a.updated_at at time zone 'Asia/Kolkata')::date)::int,
    case
      when a.stage in ('new', 'values', 'l1') and l1.status = 'draft' then 'Finish the L1 call'
      when a.stage in ('new', 'values', 'l1') and v.submitted_at is null and a.via = 'careers' then 'Waiting for the values test, then the L1 call'
      when a.stage in ('new', 'values', 'l1') then 'L1 call'
      when a.stage = 'l2' and l2.status = 'done' then 'Owner to prepare the offer'
      when a.stage = 'l2' and l2.id is not null then 'Finish round 2'
      when a.stage = 'l2' then 'Round 2 with the owner'
      when a.stage = 'offer' then 'Waiting for the answer to the offer, or the joining steps'
      when a.stage = 'hold' then 'On hold: decide within a week'
      else null
    end,
    pr.full_name, l1.band, l1.weighted, l2.band, l2.decision, o.status, a.joined_on
  from public.hiring_applications a
  join public.hiring_candidates c on c.id = a.candidate_id
  join public.hiring_positions p on p.id = a.position_id
  left join public.hiring_values v on v.application_id = a.id
  left join public.hiring_l1 l1 on l1.application_id = a.id
  left join public.hiring_l2 l2 on l2.application_id = a.id
  left join public.hiring_offers o on o.application_id = a.id
  left join public.profiles pr on pr.id = a.assigned_to
  where a.stage not in ('rejected', 'pool')
    and (a.stage <> 'hired' or a.joined_on >= current_date - 14)
  order by case a.stage when 'offer' then 1 when 'l2' then 2 when 'l1' then 3 when 'values' then 4 when 'new' then 5 when 'hold' then 6 else 7 end,
    a.created_at
  limit 100
$$;
revoke execute on function public.brain_hiring_queue() from public, anon;
grant execute on function public.brain_hiring_queue() to authenticated;
