// Academy endpoint for the Control Centre app (owner and path managers only).
//
//   POST { action: 'transcribe_piece', lesson_id, offset, piece_seconds, duration, audio, language? }
//        One 25-second WAV piece (base64) of an uploaded video -> Sarvam AI -> saved into the
//        transcript. The last piece also writes the chapters. Pieces can be resent; a piece
//        replaces whatever was saved from its start time on.
//   POST { action: 'save_captions', lesson_id, text }
//        Captions pasted from YouTube Studio (SRT, VTT or the transcript panel) -> transcript + chapters.
//   POST { action: 'chapters', lesson_id }          -> writes the chapters again
//   POST { action: 'draft_questions', lesson_id, count?, language? }
//        Claude drafts ASK questions from the transcript. Saved as drafts for the owner to review.
//
// Everything is read and written AS the signed-in person, so the database's rules decide who may
// change a lesson. The service key only reads the business profile.
import { adminClient, bearer, corsHeaders, json, userClient } from '../_shared/common.ts';
import { MissingKeyError } from '../brain/config.ts';
import { AcademyAiError, type Ask, chapters, type LessonInfo, questions } from './ai.ts';
import { MissingSarvamKeyError, SarvamError, transcribePiece } from './sarvam.ts';
import { checkSegments, group, parseCaptions, plainText, type Segment } from './transcript.ts';

type Body =
  | { action: 'transcribe_piece'; lesson_id: string; offset: number; piece_seconds: number; duration: number; audio: string; language?: string }
  | { action: 'save_captions'; lesson_id: string; text: string }
  | { action: 'chapters'; lesson_id: string }
  | { action: 'draft_questions'; lesson_id: string; count?: number; language?: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LANGS = new Set(['unknown', 'en-IN', 'hi-IN', 'mr-IN']);

class Refused extends Error {}

type Db = ReturnType<typeof userClient>;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = adminClient();
  const token = bearer(req);
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return json({ error: 'Sign in again.' }, 401);
  const db = userClient(token);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }
  if (!UUID_RE.test(String((body as { lesson_id?: string }).lesson_id))) return json({ error: 'Unknown video.' }, 400);

  try {
    const info = await lessonInfo(db, body.lesson_id);
    switch (body.action) {
      case 'transcribe_piece': {
        const offset = Math.max(0, Math.floor(Number(body.offset) || 0));
        const piece = Math.max(1, Math.min(29, Number(body.piece_seconds) || 25));
        const duration = Math.max(1, Math.ceil(Number(body.duration) || info.duration || 0));
        const audio = decodeBase64(String(body.audio ?? ''));
        const language = LANGS.has(String(body.language)) ? String(body.language) : 'unknown';

        const current = await readTranscript(db, body.lesson_id);
        const kept = offset === 0 ? [] : current.segments.filter((s) => s.s < offset);
        await saveTranscript(db, body.lesson_id, {
          status: 'running', source: 'sarvam', segments: kept, job_id: `upto:${offset}`, error: null,
          ...(offset === 0 ? { chapters: [], text: '' } : {}),
        });

        const heard = await transcribePiece(audio, offset, { language, keyterms: ['GFRP', 'rebar', 'A P Technologies'] });
        const segments = [...kept, ...heard.segments.filter((s) => s.s >= offset)];
        const upto = Math.min(duration, offset + piece);
        const done = upto >= duration;
        await saveTranscript(db, body.lesson_id, {
          segments, job_id: `upto:${upto}`, language: heard.language ?? current.language,
          ...(done ? { status: 'done', text: plainText(segments) } : {}),
        });
        let warning: string | null = null;
        let cost = 0;
        if (done) ({ warning, cost } = await writeChapters(db, body.lesson_id, segments, { ...info, duration }));
        return json({ upto, done, pieces: segments.length, warning, cost_usd: cost });
      }

      case 'save_captions': {
        const segments = group(checkSegments(parseCaptions(String(body.text ?? '').slice(0, 1_000_000))), 15);
        if (!segments.length) return json({ error: 'No text found. Paste the captions or the transcript text.' }, 400);
        await saveTranscript(db, body.lesson_id, {
          status: 'done', source: 'captions', segments, text: plainText(segments), job_id: null, error: null, chapters: [],
        });
        const { warning, cost } = await writeChapters(db, body.lesson_id, segments, info);
        return json({ pieces: segments.length, timed: segments.length > 1 || segments[0].s > 0, warning, cost_usd: cost });
      }

      case 'chapters': {
        const t = await readTranscript(db, body.lesson_id);
        if (!t.segments.length) return json({ error: 'This video has no transcript yet.' }, 400);
        const { warning, cost } = await writeChapters(db, body.lesson_id, t.segments, info);
        if (warning) return json({ error: warning }, 400);
        return json({ ok: true, cost_usd: cost });
      }

      case 'draft_questions': {
        const t = await readTranscript(db, body.lesson_id);
        if (!t.segments.length) return json({ error: 'Add the transcript first: transcribe the video or paste its captions.' }, 400);
        const { data: existing } = await db.from('academy_questions').select('prompt').eq('lesson_id', body.lesson_id).neq('status', 'rejected');
        const language = ['en', 'hi', 'mr'].includes(String(body.language)) ? String(body.language) : 'en';
        const drafted = await questions(t.segments, info, {
          count: Number(body.count) || 15,
          mix: info.mix,
          language,
          existing: (existing ?? []).map((q) => q.prompt),
          profile: await businessProfile(admin),
          kras: info.pathNotes,
        });
        let saved = 0;
        for (const q of drafted.value) {
          const { error } = await db.rpc('academy_save_question', {
            p: { lesson_id: body.lesson_id, ...q, status: 'draft', origin: 'ai' },
          });
          if (error) console.error(`academy save question: ${error.message}`);
          else saved++;
        }
        console.log(`academy draft_questions lesson=${body.lesson_id} saved=${saved} cost=${drafted.cost_usd.toFixed(4)} model=${drafted.model}`);
        return json({ saved, skipped: drafted.value.length - saved, cost_usd: drafted.cost_usd });
      }

      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    const message = friendly(e);
    if (message) {
      if (body.action === 'transcribe_piece' && !(e instanceof Refused)) {
        await saveTranscript(db, body.lesson_id, { status: 'failed', error: message }).catch(() => {});
      }
      return json({ error: message }, e instanceof Refused ? 403 : 400);
    }
    console.error(`academy ${body.action}: ${(e as Error).message}`);
    return json({ error: 'The Academy could not do that just now. Try again in a minute.' }, 500);
  }
});

/** A message the owner can act on, or null for an unexpected failure. */
function friendly(e: unknown): string | null {
  if (e instanceof Refused || e instanceof AcademyAiError || e instanceof SarvamError || e instanceof MissingKeyError) {
    return (e as Error).message;
  }
  if (e instanceof MissingSarvamKeyError) return e.message;
  const msg = String((e as Error)?.message ?? '');
  if (/credit balance is too low/i.test(msg)) {
    return 'The Claude account is out of credit. Add credit at console.anthropic.com › Plans & Billing, then try again.';
  }
  if (/invalid x-api-key|authentication_error/i.test(msg)) {
    return 'Claude did not accept the API key. Check ANTHROPIC_API_KEY in Supabase › Edge Functions › Secrets.';
  }
  if (/overloaded|rate_limit/i.test(msg)) return 'Claude is busy right now. Try again in a minute.';
  return null;
}

type LessonRow = {
  id: string; title: string; summary: string; duration_seconds: number | null;
  module: {
    title: string; weight_attitude: number; weight_skill: number; weight_knowledge: number;
    path: { id: string; title: string; position: string; description: string };
  };
};

async function lessonInfo(db: Db, lessonId: string): Promise<LessonInfo & { mix: Record<Ask, number>; pathNotes: string }> {
  const { data, error } = await db
    .from('academy_lessons')
    .select('id, title, summary, duration_seconds, module:academy_modules(title, weight_attitude, weight_skill, weight_knowledge, path:academy_paths(id, title, position, description))')
    .eq('id', lessonId)
    .maybeSingle<LessonRow>();
  if (error || !data) throw new Refused('Video not found.');
  // Only the owner or this path's manager may change transcripts and questions.
  const { data: canEdit } = await db.rpc('academy_can_edit', { p_lesson: lessonId });
  if (canEdit !== true) throw new Refused('Only the owner or the path manager can change this video.');
  return {
    position: data.module.path.position,
    path: data.module.path.title,
    module: data.module.title,
    lesson: data.title,
    summary: data.summary,
    duration: data.duration_seconds,
    mix: { attitude: data.module.weight_attitude, skill: data.module.weight_skill, knowledge: data.module.weight_knowledge },
    pathNotes: data.module.path.description,
  };
}

type TranscriptRow = { segments: Segment[]; language: string | null };

async function readTranscript(db: Db, lessonId: string): Promise<TranscriptRow> {
  const { data } = await db.from('academy_transcripts').select('segments, language').eq('lesson_id', lessonId).maybeSingle();
  return { segments: Array.isArray(data?.segments) ? data.segments as Segment[] : [], language: data?.language ?? null };
}

async function saveTranscript(db: Db, lessonId: string, fields: Record<string, unknown>) {
  const { error } = await db.from('academy_transcripts').upsert({ lesson_id: lessonId, ...fields }, { onConflict: 'lesson_id' });
  if (error) throw new Refused(`Could not save the transcript: ${error.message}`);
}

/** Chapters are a nice extra: if Claude can't do them now, the transcript is still saved. */
async function writeChapters(db: Db, lessonId: string, segments: Segment[], info: LessonInfo) {
  try {
    const out = await chapters(segments, info);
    await saveTranscript(db, lessonId, { chapters: out.value });
    return { warning: null as string | null, cost: out.cost_usd };
  } catch (e) {
    const message = friendly(e) ?? 'Chapters could not be written just now.';
    console.error(`academy chapters: ${(e as Error).message}`);
    return { warning: `Transcript saved. Chapters were skipped: ${message}`, cost: 0 };
  }
}

async function businessProfile(admin: ReturnType<typeof adminClient>): Promise<string> {
  const { data } = await admin.from('brain_profile').select('profile').eq('id', 1).maybeSingle();
  return data?.profile?.trim() || 'No business profile has been written yet.';
}

function decodeBase64(b64: string): Uint8Array<ArrayBuffer> {
  const clean = b64.replace(/^data:[^,]*,/, '');
  if (!clean || clean.length > 2_100_000) throw new SarvamError('That sound piece is missing or too large.');
  try {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    throw new SarvamError('That sound piece could not be read.');
  }
}
