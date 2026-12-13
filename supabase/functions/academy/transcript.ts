// Transcript helpers with no outside calls, so they are easy to test.
//
// A transcript is a list of timed pieces: { s: start second, e: end second, t: text }.
// It comes from Sarvam (uploaded videos) or from captions the owner pastes (YouTube videos).

export type Segment = { s: number; e: number | null; t: string };
export type Chapter = { s: number; title: string };

const TIME = String.raw`(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?`;

/** "01:02:03,500" / "2:03.4" / "0:05" -> seconds (whole). */
export function toSeconds(text: string): number | null {
  const m = text.trim().match(new RegExp(`^${TIME}$`));
  if (!m) return null;
  const [, h, mi, s] = m;
  return Number(h ?? 0) * 3600 + Number(mi) * 60 + Number(s);
}

/** "[mm:ss]" or "[h:mm:ss]" for prompts and display. */
export function stamp(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

function clean(text: string): string {
  return text
    .replace(/<[^>]+>/g, '') // VTT styling tags
    .replace(/\{\\[^}]*\}/g, '') // SRT styling
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Captions pasted from YouTube Studio (SRT or VTT download, or the "Show transcript" panel copy,
 * where a time sits on its own line before its text). Plain text with no times becomes one piece.
 */
export function parseCaptions(raw: string): Segment[] {
  const text = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  // SRT / VTT: "00:00:01,000 --> 00:00:04,000" then text lines until a blank line.
  const cue = new RegExp(`(${TIME})\\s*-->\\s*(${TIME})[^\\n]*\\n([\\s\\S]*?)(?=\\n\\s*\\n|$)`, 'g');
  const cues: Segment[] = [];
  for (const m of text.matchAll(cue)) {
    const s = toSeconds(m[1]);
    const e = toSeconds(m[6]);
    const t = clean(m[11].split('\n').filter((l) => !/^\d+$/.test(l.trim())).join(' '));
    if (s !== null && t) cues.push({ s, e, t });
  }
  if (cues.length) return dedupeRolling(cues);

  // Transcript panel copy: a time line, then its text (or "0:05 text" on one line).
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const timed: Segment[] = [];
  for (let i = 0; i < lines.length; i++) {
    const inline = lines[i].match(new RegExp(`^${TIME}\\s+(.+)$`));
    const alone = toSeconds(lines[i]);
    if (inline) {
      timed.push({ s: toSeconds(inline[0].split(/\s+/)[0])!, e: null, t: clean(inline[5]) });
    } else if (alone !== null) {
      const parts: string[] = [];
      while (i + 1 < lines.length && toSeconds(lines[i + 1]) === null && !new RegExp(`^${TIME}\\s+`).test(lines[i + 1])) {
        parts.push(lines[++i]);
      }
      if (parts.length) timed.push({ s: alone, e: null, t: clean(parts.join(' ')) });
    } else if (timed.length) {
      timed[timed.length - 1].t = clean(`${timed[timed.length - 1].t} ${lines[i]}`);
    }
  }
  if (timed.length >= 2 || (timed.length === 1 && lines.length <= 3)) {
    for (let i = 0; i < timed.length; i++) timed[i].e = timed[i + 1]?.s ?? null;
    return timed.filter((p) => p.t);
  }

  return [{ s: 0, e: null, t: clean(text) }];
}

/** Auto captions repeat the previous line as the next cue starts; drop that overlap. */
function dedupeRolling(cues: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const c of cues) {
    const last = out[out.length - 1];
    if (last && c.t.startsWith(last.t) && c.t.length > last.t.length) {
      out.push({ ...c, t: c.t.slice(last.t.length).trim() });
    } else if (!last || last.t !== c.t) out.push(c);
  }
  return out.filter((c) => c.t);
}

/**
 * Joins short pieces into readable ones of about `seconds` each, so prompts and "rewatch" ranges
 * point at whole thoughts, not single words.
 */
export function group(segments: Segment[], seconds = 20, maxChars = 600): Segment[] {
  const out: Segment[] = [];
  for (const p of segments) {
    const last = out[out.length - 1];
    if (last && p.s - last.s < seconds && last.t.length + p.t.length < maxChars) {
      last.t = `${last.t} ${p.t}`;
      last.e = p.e ?? last.e;
    } else out.push({ ...p });
  }
  return out;
}

/** Plain text of a transcript, for search and the FAQ later. */
export function plainText(segments: Segment[]): string {
  return segments.map((p) => p.t).join(' ').replace(/\s+/g, ' ').trim();
}

/** "[0:20] text" lines for Claude. */
export function timedText(segments: Segment[]): string {
  return segments.map((p) => `[${stamp(p.s)}] ${p.t}`).join('\n');
}

/** Pieces from the browser, checked: numbers in range, text trimmed, sorted. */
export function checkSegments(input: unknown, maxSeconds = 6 * 3600): Segment[] {
  if (!Array.isArray(input)) return [];
  const out: Segment[] = [];
  for (const raw of input.slice(0, 5000)) {
    const r = raw as Record<string, unknown>;
    const s = Number(r?.s);
    const e = r?.e === null || r?.e === undefined ? null : Number(r.e);
    const t = typeof r?.t === 'string' ? clean(r.t).slice(0, 2000) : '';
    if (!t || !Number.isFinite(s) || s < 0 || s > maxSeconds) continue;
    out.push({ s: Math.floor(s), e: e !== null && Number.isFinite(e) && e >= s ? Math.ceil(e) : null, t });
  }
  return out.sort((a, b) => a.s - b.s);
}

/** Chapters from Claude, checked against the video length. */
export function checkChapters(input: unknown, duration: number | null): Chapter[] {
  if (!Array.isArray(input)) return [];
  const out: Chapter[] = [];
  for (const raw of input) {
    const r = raw as Record<string, unknown>;
    const s = Math.floor(Number(r?.start_seconds ?? r?.s));
    const title = typeof r?.title === 'string' ? r.title.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    if (!title || !Number.isFinite(s) || s < 0 || (duration && s >= duration)) continue;
    if (out.some((c) => c.s === s)) continue;
    out.push({ s, title });
  }
  out.sort((a, b) => a.s - b.s);
  if (out.length && out[0].s > 0 && out[0].s < 15) out[0].s = 0;
  return out.slice(0, 20);
}
