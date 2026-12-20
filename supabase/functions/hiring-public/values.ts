// Values test scoring. Runs only on the server: the answer key is read from the database here
// and never sent to the candidate's phone.

export type Pick = { most?: string; least?: string };
export type Key = Record<string, { target: string; counter: string }>;

export const BLOCK_SECS = 90;
export const WRITTEN_SECS = 240;
export const WRITTEN_IDS = ['w1', 'w2', 'w3'] as const;

/** Raw range is -40..+30: most = on-values +2 / trap -2; least = trap +1 / on-values -2. */
export function scoreValues(answers: Record<string, Pick>, key: Key) {
  let raw = 0;
  const flags: string[] = [];
  for (const code of Object.keys(key)) {
    const k = key[code];
    const pick = answers[code] ?? {};
    const most = (pick.most ?? '').toLowerCase();
    const least = (pick.least ?? '').toLowerCase();

    if (most === k.target) raw += 2;
    else if (most === k.counter) {
      raw -= 2;
      flags.push(`${code}.most=${most}`);
    }

    if (least === k.counter) raw += 1;
    else if (least === k.target) {
      raw -= 2;
      flags.push(`${code}.least=${least}`);
    }
  }
  const max = Object.keys(key).length * 3;
  const pct = max ? Math.max(0, Math.min(100, Math.round((raw / max) * 100))) : 0;
  return { raw, pct, flags };
}

export type Verdict = 'advance' | 'borderline' | 'decline';

export function valuesVerdict(raw: number, flagCount: number, terminated: boolean): Verdict {
  if (terminated) return 'decline';
  if (flagCount >= 3) return 'decline';
  if (raw >= 22 && flagCount <= 1) return 'advance';
  if (raw >= 15 && flagCount <= 2) return 'borderline';
  return 'decline';
}

export type WStats = { chars?: number; ms?: number; keys?: number; backspaces?: number; maxChunk?: number };
export type Telemetry = {
  // Times the candidate left the test window (the first one is a warning, the second ends the test).
  leaves?: number;
  pasteAttempts?: number;
  copyAttempts?: number;
  fastAnswers?: number;
  // Touch-screen phone: soft keyboards (swipe, word suggestions) don't report every keystroke,
  // so the keystroke-ratio checks are skipped.
  touch?: boolean;
  w?: Record<string, WStats>;
};

export type Integrity = 'clean' | 'review' | 'suspect' | 'invalid';

/**
 * Integrity from the browser's signals plus the server's own clock.
 * `elapsedSecs` is measured by the server (start → submit), so it cannot be faked.
 */
export function scoreIntegrity(
  t: Telemetry,
  terminated: boolean,
  reason: string | null,
  written: Record<string, string>,
  elapsedSecs: number,
  blockCount: number,
) {
  const notes: string[] = [];
  if (terminated) {
    return { score: 0, verdict: 'invalid' as Integrity, notes: [`Test ended: ${reason || 'left the test'}`] };
  }
  let s = 100;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

  const leaves = n(t.leaves);
  const paste = n(t.pasteAttempts);
  const copy = n(t.copyAttempts);
  const fast = n(t.fastAnswers);

  if (leaves > 0) {
    s -= 25;
    notes.push(`Left the test window ${leaves}×`);
  }
  if (paste > 0) {
    s -= 30;
    notes.push(`Tried to paste ${paste}×`);
  }
  if (copy > 0) {
    s -= 10;
    notes.push(`Tried to copy ${copy}×`);
  }
  if (fast >= 3) {
    s -= 20;
    notes.push(`${fast} blocks answered in under 8 seconds`);
  }

  const w = t.w ?? {};
  for (const id of WRITTEN_IDS) {
    const ws = w[id] ?? {};
    const chars = n(ws.chars);
    const keys = n(ws.keys);
    const back = n(ws.backspaces);
    const chunk = n(ws.maxChunk);
    const ms = n(ws.ms);
    const label = id.toUpperCase();

    if (chunk > 40) {
      s -= 30;
      notes.push(`${label}: ${chunk} characters appeared at once`);
    }
    if (!t.touch) {
      if (chars > 300 && keys < chars * 0.5) {
        s -= 25;
        notes.push(`${label}: too few keystrokes (${keys} for ${chars} characters)`);
      }
      if (chars > 400 && back === 0) {
        s -= 15;
        notes.push(`${label}: no corrections in a long answer`);
      }
    }
    if (ms > 5000) {
      const cps = chars / (ms / 1000);
      if (cps > 9.2) {
        s -= 20;
        notes.push(`${label}: typed at ${cps.toFixed(1)} characters a second`);
      }
    }
  }

  const total = WRITTEN_IDS.reduce((sum, id) => sum + (written[id]?.trim().length ?? 0), 0);
  if (total < 200) {
    s -= 15;
    notes.push(`Very short written answers (${total} characters in all)`);
  }

  // Server clock: the whole test cannot take less than a couple of minutes, or far longer than allowed.
  const allowed = blockCount * BLOCK_SECS + WRITTEN_IDS.length * WRITTEN_SECS;
  if (elapsedSecs < 120) {
    s -= 20;
    notes.push(`Finished in ${elapsedSecs} seconds`);
  } else if (elapsedSecs > allowed + 300) {
    s -= 15;
    notes.push(`Took ${Math.round(elapsedSecs / 60)} minutes (allowed ${Math.round(allowed / 60)})`);
  }

  s = Math.max(0, Math.min(100, s));
  const verdict: Integrity = s >= 80 ? 'clean' : s >= 50 ? 'review' : 'suspect';
  return { score: s, verdict, notes };
}

/** Keeps only well-formed picks for known blocks. */
export function cleanAnswers(raw: unknown, codes: string[]): Record<string, Pick> {
  const out: Record<string, Pick> = {};
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;
  for (const code of codes) {
    const p = src[code];
    if (!p || typeof p !== 'object') continue;
    const most = String((p as Pick).most ?? '').toLowerCase();
    const least = String((p as Pick).least ?? '').toLowerCase();
    const pick: Pick = {};
    if (/^[a-d]$/.test(most)) pick.most = most;
    if (/^[a-d]$/.test(least) && least !== most) pick.least = least;
    if (pick.most || pick.least) out[code] = pick;
  }
  return out;
}

export function cleanWritten(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const id of WRITTEN_IDS) {
    const v = src[id];
    out[id] = typeof v === 'string' ? v.slice(0, 4000) : '';
  }
  return out;
}

export function cleanTelemetry(raw: unknown): Telemetry {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1e7, Math.round(v))) : 0);
  const w: Record<string, WStats> = {};
  const srcW = src.w && typeof src.w === 'object' ? (src.w as Record<string, Record<string, unknown>>) : {};
  for (const id of WRITTEN_IDS) {
    const x = srcW[id] ?? {};
    w[id] = { chars: num(x.chars), ms: num(x.ms), keys: num(x.keys), backspaces: num(x.backspaces), maxChunk: num(x.maxChunk) };
  }
  return {
    leaves: num(src.leaves),
    pasteAttempts: num(src.pasteAttempts),
    copyAttempts: num(src.copyAttempts),
    fastAnswers: num(src.fastAnswers),
    touch: src.touch === true,
    w,
  };
}

const VERDICT_TEXT: Record<Verdict, string> = { advance: 'Advance', borderline: 'Borderline', decline: 'Decline' };
const INTEGRITY_TEXT: Record<Integrity, string> = { clean: 'Clean', review: 'Review', suspect: 'Suspect', invalid: 'Ended early' };

export function summaryLine(v: Verdict, pct: number, i: Integrity) {
  return `Values test: ${VERDICT_TEXT[v]} ${pct}% · integrity ${INTEGRITY_TEXT[i]}`;
}
