// Sarvam AI speech to text, for videos uploaded to the Academy.
//
// Sarvam's quick API takes clips under 30 seconds, so the owner's browser cuts the video's sound
// into 25-second WAV pieces (16 kHz mono) and sends them one at a time with their start time.
// Each piece comes back as timed text, shifted to its place in the video.
//
// API (from Sarvam's official SDK): POST https://api.sarvam.ai/speech-to-text, multipart form,
// header "api-subscription-key". Model saaras:v4 in "codemix" mode writes English words in
// English and Hindi / Marathi words in their own script, the way factory and sales talk sounds.
// The key is saved by the owner in Supabase › Edge Functions › Secrets as SARVAM_API_KEY.
import type { Segment } from './transcript.ts';

export const SARVAM_URL = 'https://api.sarvam.ai/speech-to-text';
export const SARVAM_MODEL = Deno.env.get('SARVAM_MODEL') || 'saaras:v4';

/** Longest piece we accept, in bytes (25 s of 16 kHz mono 16-bit WAV is about 800 KB). */
export const MAX_PIECE_BYTES = 1_500_000;

export class SarvamError extends Error {}

export class MissingSarvamKeyError extends SarvamError {
  constructor() {
    super('The Sarvam AI key is not set yet. The owner saves it in Supabase › Edge Functions › Secrets as SARVAM_API_KEY. Until then, paste captions instead.');
  }
}

type Word = { text?: string; start?: number | null; end?: number | null };
type Reply = {
  transcript?: string;
  language_code?: string | null;
  words?: Word[] | null;
  segments?: { text?: string; start?: number; end?: number }[] | null;
};

/**
 * One piece of sound -> timed text, shifted by `offset` seconds.
 * Words are joined into short lines (about 8 seconds), so "rewatch" can point at the right moment.
 */
export async function transcribePiece(
  wav: Uint8Array,
  offset: number,
  opts: { language?: string; keyterms?: string[]; fetchFn?: typeof fetch; key?: string } = {},
): Promise<{ segments: Segment[]; language: string | null }> {
  const key = opts.key ?? Deno.env.get('SARVAM_API_KEY');
  if (!key) throw new MissingSarvamKeyError();
  if (wav.byteLength < 1000) return { segments: [], language: null };
  if (wav.byteLength > MAX_PIECE_BYTES) throw new SarvamError('That sound piece is too long. Refresh the page and try again.');

  const form = new FormData();
  form.append('file', new Blob([wav as Uint8Array<ArrayBuffer>], { type: 'audio/wav' }), 'piece.wav');
  form.append('model', SARVAM_MODEL);
  form.append('mode', 'codemix');
  form.append('language_code', opts.language || 'unknown');
  form.append('timestamp_granularity', 'word');
  if (opts.keyterms?.length) form.append('keyterms', JSON.stringify(opts.keyterms.slice(0, 50).map((k) => k.slice(0, 64))));

  const res = await (opts.fetchFn ?? fetch)(SARVAM_URL, {
    method: 'POST',
    headers: { 'api-subscription-key': key },
    body: form,
  });
  if (!res.ok) throw new SarvamError(await explain(res));
  const data = (await res.json()) as Reply;
  return { segments: toSegments(data, offset), language: data.language_code ?? null };
}

export function toSegments(data: Reply, offset: number, lineSeconds = 8): Segment[] {
  const at = (n: number) => Math.round((offset + n) * 10) / 10;
  const words = (data.words ?? []).filter((w) => w.text?.trim());
  if (words.length) {
    const out: Segment[] = [];
    let line: { s: number; e: number; parts: string[] } | null = null;
    let lastTime = 0;
    for (const w of words) {
      const start = typeof w.start === 'number' ? w.start : lastTime;
      const end = typeof w.end === 'number' ? w.end : start;
      lastTime = end;
      if (!line || start - line.s >= lineSeconds) {
        if (line) out.push({ s: Math.floor(at(line.s)), e: Math.ceil(at(line.e)), t: line.parts.join(' ') });
        line = { s: start, e: end, parts: [] };
      }
      line.parts.push(w.text!.trim());
      line.e = Math.max(line.e, end);
    }
    if (line) out.push({ s: Math.floor(at(line.s)), e: Math.ceil(at(line.e)), t: line.parts.join(' ') });
    return out;
  }
  const segs = (data.segments ?? []).filter((s) => s.text?.trim());
  if (segs.length) {
    return segs.map((s) => ({ s: Math.floor(at(s.start ?? 0)), e: Math.ceil(at(s.end ?? s.start ?? 0)), t: s.text!.trim() }));
  }
  const text = data.transcript?.trim();
  return text ? [{ s: Math.floor(offset), e: null, t: text }] : [];
}

async function explain(res: Response): Promise<string> {
  let detail = '';
  try {
    const body = await res.json();
    detail = String(body?.error?.message ?? body?.message ?? body?.detail ?? '').slice(0, 200);
  } catch { /* not JSON */ }
  if (res.status === 401 || res.status === 403) return 'Sarvam AI did not accept the key. Check SARVAM_API_KEY in Supabase › Edge Functions › Secrets.';
  if (res.status === 402 || /credit|balance|quota/i.test(detail)) return 'Sarvam AI says the account is out of credit. Add credit in the Sarvam dashboard, then try again.';
  if (res.status === 429) return 'Sarvam AI is busy. Wait a minute and press Transcribe again; finished pieces are kept.';
  return `Sarvam AI could not read this piece (${res.status}${detail ? `: ${detail}` : ''}).`;
}
