-- Hiring Phase 2: careers page, online values test, CV upload.
--
-- The public never touches these tables. The website talks to the `hiring-public` edge function,
-- which checks every request and writes with the service role. The values test wording and its
-- answer key live only in the database (the code repository is public), and the key is readable
-- by the owner alone. Scoring happens inside the edge function, so the key never reaches a phone.

-- ── Applications: what a careers-page applicant tells us, and the link to their test ─────────
alter table public.hiring_applications
  -- Secret part of the candidate's test link (/careers/test.html?t=...).
  add column test_token uuid not null default gen_random_uuid(),
  -- 'desk' = added by us in Control Centre; 'careers' = applied on the website.
  add column via text not null default 'desk' check (via in ('desk', 'careers')),
  add column experience_years int check (experience_years between 0 and 50),
  add column current_work text not null default '' check (length(current_work) <= 200),
  add column apply_note text not null default '' check (length(apply_note) <= 1500),
  -- Path inside the private hiring-cv bucket.
  add column cv_path text;

create unique index hiring_applications_test_token on public.hiring_applications (test_token);
create index hiring_applications_via_created on public.hiring_applications (via, created_at desc);

-- ── Values test content (same for every position) ──────────────────────────────────────────
create table public.hiring_values_items (
  code text primary key check (code ~ '^(b|w)[0-9]{1,2}$'),
  kind text not null check (kind in ('block', 'written')),
  sort int not null default 0,
  -- {"en": "...", "hi": "...", "mr": "..."}
  stem jsonb not null,
  -- Written questions: the helper line under the question, same shape as stem.
  sub jsonb not null default '{}'::jsonb,
  -- Blocks: [{"letter": "a", "text": {"en": "...", "hi": "...", "mr": "..."}}, ...] (4 options)
  options jsonb not null default '[]'::jsonb,
  -- Owner's note on what the block looks for (never shown to candidates).
  theme text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  check (kind = 'written' or jsonb_array_length(options) = 4)
);

-- The answer key. One on-values statement (target) and one polished trap (counter) per block.
create table public.hiring_values_key (
  code text primary key references public.hiring_values_items (code) on delete cascade,
  target text not null check (target in ('a', 'b', 'c', 'd')),
  counter text not null check (counter in ('a', 'b', 'c', 'd')),
  check (target <> counter)
);

-- ── One values test per application ────────────────────────────────────────────────────────
create table public.hiring_values (
  application_id uuid primary key references public.hiring_applications (id) on delete cascade,
  lang text not null default 'en' check (lang in ('en', 'hi', 'mr')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  -- {"b1": {"most": "b", "least": "a"}, ...}
  answers jsonb not null default '{}'::jsonb,
  -- {"w1": "...", "w2": "...", "w3": "..."}
  written jsonb not null default '{}'::jsonb,
  telemetry jsonb not null default '{}'::jsonb,
  raw int,
  pct int check (pct between 0 and 100),
  flags text[] not null default '{}',
  verdict text check (verdict in ('advance', 'borderline', 'decline')),
  integrity_score int check (integrity_score between 0 and 100),
  integrity text check (integrity in ('clean', 'review', 'suspect', 'invalid')),
  integrity_notes text[] not null default '{}',
  terminated boolean not null default false,
  terminate_reason text,
  seconds int
);

alter table public.hiring_values_items enable row level security;
alter table public.hiring_values_key enable row level security;
alter table public.hiring_values enable row level security;

create trigger hiring_values_items_touch before update on public.hiring_values_items
  for each row execute function public.touch_updated_at();

-- Interviewers can read the questions (to understand the result); only the owner changes them.
create policy "hiring members read values items" on public.hiring_values_items
  for select to authenticated using (private.hiring_member());
create policy "owner writes values items" on public.hiring_values_items
  for all to authenticated using (private.is_owner()) with check (private.is_owner());

-- The key is for the owner's eyes only.
create policy "owner reads values key" on public.hiring_values_key
  for select to authenticated using (private.is_owner());
create policy "owner writes values key" on public.hiring_values_key
  for all to authenticated using (private.is_owner()) with check (private.is_owner());

create policy "hiring members read values results" on public.hiring_values
  for select to authenticated using (private.hiring_member());

-- ── Allow a retake (the candidate's phone died, a call came in, ...) ───────────────────────
create or replace function private.hiring_values_reset(p_application uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  select private.is_owner() or exists (
    select 1 from public.hiring_members m
    where m.user_id = auth.uid() and m.can_l1 and private.hiring_member()
  ) into v_ok;
  if not v_ok then
    raise exception 'Only the owner or an interviewer can allow a retake.';
  end if;

  delete from public.hiring_values where application_id = p_application;
  if not found then
    raise exception 'There is no test to reset.';
  end if;

  insert into public.hiring_events (application_id, kind, detail, by_id)
  values (p_application, 'values_reset', 'Retake allowed', auth.uid());
end;
$$;

create or replace function public.hiring_values_reset(p_application uuid)
returns void
language sql
security invoker
set search_path = ''
as $$ select private.hiring_values_reset(p_application); $$;

revoke all on function private.hiring_values_reset(uuid) from public, anon;
revoke all on function public.hiring_values_reset(uuid) from public, anon;
grant execute on function private.hiring_values_reset(uuid) to authenticated;
grant execute on function public.hiring_values_reset(uuid) to authenticated;

-- ── CVs: private bucket. Uploads only through a signed link the edge function issues. ──────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hiring-cv', 'hiring-cv', false, 5242880,
  array['application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy "hiring members read CVs" on storage.objects
  for select to authenticated
  using (bucket_id = 'hiring-cv' and private.hiring_member());
