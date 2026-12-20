// Public side of hiring: the careers page, the apply form and the online values test.
// Candidates never touch the hiring tables; every request is checked here and written with the
// service role. The values test key stays in the database and the scoring happens here.
import { adminClient, corsHeaders, json } from '../_shared/common.ts';
import { clip, cleanEmail, cleanPhone, cvExt, int, isUuid, sourceFrom } from './apply.ts';
import {
  BLOCK_SECS,
  cleanAnswers,
  cleanTelemetry,
  cleanWritten,
  type Key,
  scoreIntegrity,
  scoreValues,
  summaryLine,
  valuesVerdict,
  WRITTEN_SECS,
} from './values.ts';

const LANGS = ['en', 'hi', 'mr'] as const;
type Lang = (typeof LANGS)[number];
// A test left open longer than this counts as interrupted.
const STALE_MINUTES = 45;
// Careers-page applications allowed per hour across the whole site (stops floods).
const HOURLY_LIMIT = 60;

const PUBLIC_POSITION =
  'slug, title, department, location, work_mode, timings, experience, incentive, one_liner, about, jd, requirements';

type Admin = ReturnType<typeof adminClient>;
type Body = Record<string, unknown>;

async function positions(admin: Admin) {
  const { data, error } = await admin
    .from('hiring_positions')
    .select(PUBLIC_POSITION)
    .eq('status', 'open')
    .order('sort');
  if (error) return json({ error: 'Could not load the openings.' }, 500);
  return json({ positions: data ?? [] });
}

async function position(admin: Admin, b: Body) {
  const slug = clip(b.slug, 60);
  const { data } = await admin
    .from('hiring_positions')
    .select(PUBLIC_POSITION)
    .eq('slug', slug)
    .eq('status', 'open')
    .maybeSingle();
  if (!data) return json({ error: 'This opening is closed or does not exist.' }, 404);
  return json({ position: data });
}

async function apply(admin: Admin, b: Body) {
  // Hidden field real people never fill. Bots do; pretend it worked.
  if (clip(b.website_url, 200)) return json({ ok: true, token: crypto.randomUUID() });

  const name = clip(b.name, 120);
  const phone = cleanPhone(b.phone);
  const email = clip(b.email, 160) ? cleanEmail(b.email) : null;
  if (name.length < 2) return json({ error: 'Enter your full name.' }, 400);
  if (!phone) return json({ error: 'Enter a valid 10-digit mobile number.' }, 400);
  if (clip(b.email, 160) && !email) return json({ error: 'Check your email address.' }, 400);

  const { data: pos } = await admin
    .from('hiring_positions')
    .select('id, title')
    .eq('slug', clip(b.slug, 60))
    .eq('status', 'open')
    .maybeSingle();
  if (!pos) return json({ error: 'This opening is closed.' }, 404);

  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin
    .from('hiring_applications')
    .select('id', { count: 'exact', head: true })
    .eq('via', 'careers')
    .gte('created_at', hourAgo);
  if ((count ?? 0) >= HOURLY_LIMIT) {
    return json({ error: 'We are receiving many applications right now. Please try again in an hour.' }, 429);
  }

  const city = clip(b.city, 80);
  const profile = b.profile === 'fresher' ? 'fresher' : 'experienced';

  // One candidate per phone number. Fill in details we did not have; never overwrite.
  let candidateId: string;
  const { data: existing } = await admin
    .from('hiring_candidates')
    .select('id, email, city')
    .eq('phone', phone)
    .maybeSingle();
  if (existing) {
    candidateId = existing.id;
    const patch: Record<string, string> = {};
    if (!existing.email && email) patch.email = email;
    if (!existing.city && city) patch.city = city;
    if (Object.keys(patch).length) await admin.from('hiring_candidates').update(patch).eq('id', candidateId);
  } else {
    const { data: created, error } = await admin
      .from('hiring_candidates')
      .insert({ name, phone, email, city, source: sourceFrom(b.src) })
      .select('id')
      .single();
    if (error || !created) return json({ error: 'Could not save your application. Please try again.' }, 500);
    candidateId = created.id;
  }

  // Already applied for this job: give the test link back only if the test was never started.
  const { data: prior } = await admin
    .from('hiring_applications')
    .select('id, test_token')
    .eq('candidate_id', candidateId)
    .eq('position_id', pos.id)
    .maybeSingle();
  if (prior) {
    const { data: test } = await admin
      .from('hiring_values')
      .select('application_id')
      .eq('application_id', prior.id)
      .maybeSingle();
    return json({ ok: true, already: true, token: test ? null : prior.test_token });
  }

  const { data: app, error: appErr } = await admin
    .from('hiring_applications')
    .insert({
      candidate_id: candidateId,
      position_id: pos.id,
      via: 'careers',
      profile,
      experience_years: profile === 'fresher' ? 0 : int(b.experience_years, 0, 50),
      current_work: clip(b.current_work, 200),
      notice_days: int(b.notice_days, 0, 365),
      current_ctc: int(b.current_ctc, 0, 10_000_000),
      expected_ctc: int(b.expected_ctc, 0, 10_000_000),
      apply_note: clip(b.note, 1500),
    })
    .select('id, test_token')
    .single();
  if (appErr || !app) return json({ error: 'Could not save your application. Please try again.' }, 500);

  await admin.from('hiring_events').insert({
    application_id: app.id,
    kind: 'added',
    detail: `Applied on the careers page (${sourceFrom(b.src)})`,
  });

  // Optional CV: a one-time upload link into the private bucket.
  let cvUpload: { url: string } | null = null;
  const ext = b.cv && typeof b.cv === 'object' ? cvExt((b.cv as Body).type, (b.cv as Body).size) : null;
  if (ext) {
    const { data: signed } = await admin.storage.from('hiring-cv').createSignedUploadUrl(`${app.id}/cv.${ext}`);
    if (signed?.signedUrl) cvUpload = { url: signed.signedUrl };
  }

  return json({ ok: true, token: app.test_token, cv_upload: cvUpload });
}

async function appByToken(admin: Admin, token: unknown) {
  if (!isUuid(token)) return null;
  const { data } = await admin
    .from('hiring_applications')
    .select('id, stage, cv_path, candidate:hiring_candidates(name), position:hiring_positions(title)')
    .eq('test_token', token)
    .maybeSingle();
  return data as
    | { id: string; stage: string; cv_path: string | null; candidate: { name: string } | null; position: { title: string } | null }
    | null;
}

async function cvDone(admin: Admin, b: Body) {
  const app = await appByToken(admin, b.token);
  if (!app) return json({ error: 'Link not valid.' }, 404);
  const { data: files } = await admin.storage.from('hiring-cv').list(app.id);
  const file = (files ?? []).find((f) => f.name.startsWith('cv.'));
  if (!file) return json({ error: 'The CV did not arrive. You can send it on WhatsApp instead.' }, 400);
  if (app.cv_path !== `${app.id}/${file.name}`) {
    await admin.from('hiring_applications').update({ cv_path: `${app.id}/${file.name}` }).eq('id', app.id);
    await admin.from('hiring_events').insert({ application_id: app.id, kind: 'cv', detail: 'CV uploaded' });
  }
  return json({ ok: true });
}

type ValuesRow = { started_at: string; submitted_at: string | null; lang: string };

function testState(row: ValuesRow | null) {
  if (!row) return 'ready';
  if (row.submitted_at) return 'done';
  const age = (Date.now() - new Date(row.started_at).getTime()) / 60000;
  return age > STALE_MINUTES ? 'interrupted' : 'started';
}

async function valuesRow(admin: Admin, appId: string) {
  const { data } = await admin
    .from('hiring_values')
    .select('started_at, submitted_at, lang')
    .eq('application_id', appId)
    .maybeSingle();
  return data as ValuesRow | null;
}

async function testOpen(admin: Admin, b: Body) {
  const app = await appByToken(admin, b.token);
  if (!app) return json({ error: 'This test link is not valid. Please check the link we sent you.' }, 404);
  const row = await valuesRow(admin, app.id);
  return json({
    name: (app.candidate?.name ?? '').split(' ')[0],
    position: app.position?.title ?? '',
    state: testState(row),
  });
}

type Item = {
  code: string;
  kind: 'block' | 'written';
  stem: Record<string, string>;
  sub: Record<string, string>;
  options: { letter: string; text: Record<string, string> }[];
};

async function loadItems(admin: Admin) {
  const { data } = await admin
    .from('hiring_values_items')
    .select('code, kind, stem, sub, options')
    .eq('active', true)
    .order('sort');
  return (data ?? []) as Item[];
}

async function testStart(admin: Admin, b: Body) {
  const app = await appByToken(admin, b.token);
  if (!app) return json({ error: 'This test link is not valid.' }, 404);
  const lang: Lang = (LANGS as readonly string[]).includes(String(b.lang)) ? (b.lang as Lang) : 'en';

  const row = await valuesRow(admin, app.id);
  if (row) return json({ state: testState(row) === 'done' ? 'done' : 'interrupted' });

  const { error } = await admin.from('hiring_values').insert({ application_id: app.id, lang });
  if (error) return json({ state: 'interrupted' });
  await admin.from('hiring_events').insert({
    application_id: app.id,
    kind: 'values_started',
    detail: `Values test started (${lang === 'en' ? 'English' : lang === 'hi' ? 'Hindi' : 'Marathi'})`,
  });

  const pick = (m: Record<string, string>) => m?.[lang] || m?.en || '';
  const items = (await loadItems(admin)).map((it) => ({
    code: it.code,
    kind: it.kind,
    stem: pick(it.stem),
    sub: pick(it.sub),
    options: it.options.map((o) => ({ letter: o.letter, text: pick(o.text) })),
  }));
  return json({ state: 'started', items, secs: { block: BLOCK_SECS, written: WRITTEN_SECS } });
}

async function testSubmit(admin: Admin, b: Body) {
  const app = await appByToken(admin, b.token);
  if (!app) return json({ error: 'This test link is not valid.' }, 404);

  const { data: row } = await admin
    .from('hiring_values')
    .select('started_at, submitted_at')
    .eq('application_id', app.id)
    .maybeSingle();
  if (!row) return json({ error: 'The test was not started.' }, 400);
  if (row.submitted_at) return json({ ok: true, already: true });

  const items = await loadItems(admin);
  const blockCodes = items.filter((i) => i.kind === 'block').map((i) => i.code);
  const { data: keyRows } = await admin.from('hiring_values_key').select('code, target, counter');
  const key: Key = {};
  for (const k of keyRows ?? []) if (blockCodes.includes(k.code)) key[k.code] = { target: k.target, counter: k.counter };

  const answers = cleanAnswers(b.answers, blockCodes);
  const written = cleanWritten(b.written);
  const telemetry = cleanTelemetry(b.telemetry);
  const terminated = b.terminated === true;
  const reason = terminated ? clip(b.terminate_reason, 60) || 'left the test' : null;
  const elapsed = Math.round((Date.now() - new Date(row.started_at).getTime()) / 1000);

  const { raw, pct, flags } = scoreValues(answers, key);
  const verdict = valuesVerdict(raw, flags.length, terminated);
  const integrity = scoreIntegrity(telemetry, terminated, reason, written, elapsed, blockCodes.length);

  const { error } = await admin
    .from('hiring_values')
    .update({
      submitted_at: new Date().toISOString(),
      answers,
      written,
      telemetry,
      raw,
      pct,
      flags,
      verdict,
      integrity_score: integrity.score,
      integrity: integrity.verdict,
      integrity_notes: integrity.notes,
      terminated,
      terminate_reason: reason,
      seconds: elapsed,
    })
    .eq('application_id', app.id)
    .is('submitted_at', null);
  if (error) return json({ error: 'Could not save your answers. Please contact us on WhatsApp.' }, 500);

  if (app.stage === 'new') await admin.from('hiring_applications').update({ stage: 'values' }).eq('id', app.id);
  await admin.from('hiring_events').insert({
    application_id: app.id,
    kind: 'values_done',
    detail: summaryLine(verdict, pct, integrity.verdict),
  });

  // The candidate is never told the score.
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let b: Body;
  try {
    b = await req.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }

  const admin = adminClient();
  try {
    switch (b.action) {
      case 'positions':
        return await positions(admin);
      case 'position':
        return await position(admin, b);
      case 'apply':
        return await apply(admin, b);
      case 'cv_done':
        return await cvDone(admin, b);
      case 'test_open':
        return await testOpen(admin, b);
      case 'test_start':
        return await testStart(admin, b);
      case 'test_submit':
        return await testSubmit(admin, b);
      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    console.error('hiring-public', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
