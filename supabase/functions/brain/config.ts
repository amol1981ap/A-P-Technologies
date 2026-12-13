// Every Business Brain setting in one place.
//
// Two models, two jobs:
// - THE BRAIN answers a person's question. It picks tools, reads the results and reasons across
//   departments. Tens of questions a day, each needs judgment.
// - THE ANALYST reads each lead (its calls, notes and quotes) once and writes a short structured
//   read back. Many records, each simple, so it runs on the cheapest model.
// Override either with a Supabase secret (BRAIN_MODEL / ANALYST_MODEL) without changing code.
import Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';

export const BRAIN_MODEL = Deno.env.get('BRAIN_MODEL') || 'claude-sonnet-5-5';
export const ANALYST_MODEL = Deno.env.get('ANALYST_MODEL') || 'claude-haiku-5-5';

/** How many tool rounds one question may take, and how much of the chat it remembers. */
export const MAX_TOOL_ROUNDS = 8;
export const HISTORY_TURNS = 10;
export const MAX_QUESTION_CHARS = 4000;

/** Stop starting new rounds after this long, so the app never waits past the function's time limit. */
export const DEADLINE_MS = 120_000;

/** A proposed change must be confirmed within this many minutes, or it is dropped. */
export const ACTION_TTL_MINUTES = 30;

/** The Analyst reads at most this many leads per run, this many at a time. */
export const ANALYSE_BATCH = 30;
export const ANALYSE_CONCURRENCY = 4;

/** Keep any one tool result under this many characters so a broad query can't flood the Brain. */
export const MAX_TOOL_RESULT_CHARS = 60_000;

export const TIME_ZONE = 'Asia/Kolkata';

/** Models that accept the server-side refusal fallback. */
export const FALLBACK_MODELS = new Set(['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-2', 'claude-fable-5-1']);
export const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

/** List prices in US dollars per million tokens. Check anthropic.com/pricing before budgeting. */
const PRICES: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

type Usage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

/** What one Claude response cost, in US dollars. */
export function costOf(model: string, u: Usage): number {
  const p = PRICES[model] ?? PRICES[BRAIN_MODEL] ?? PRICES['claude-sonnet-5-5'];
  return (
    u.input_tokens * p.input +
    u.output_tokens * p.output +
    (u.cache_read_input_tokens ?? 0) * p.cacheRead +
    (u.cache_creation_input_tokens ?? 0) * p.cacheWrite
  ) / 1e6;
}

export class MissingKeyError extends Error {
  constructor() {
    super('The Claude API key is not set yet. The owner saves it in Supabase › Edge Functions › Secrets as ANTHROPIC_API_KEY.');
  }
}

let client: Anthropic | null = null;

/** One Claude client per function instance. The SDK retries rate limits and overloads for us. */
export function claude(): Anthropic {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) throw new MissingKeyError();
  client ??= new Anthropic({ apiKey, maxRetries: 3 });
  return client;
}

/** "Saturday, 13 December 2026, 4:05 pm" in India time. */
export function nowInIndia(): string {
  return new Date().toLocaleString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE,
  });
}

/** A plain message for Claude account problems the owner can fix, or null for anything else. */
export function claudeProblem(message: string): string | null {
  if (/credit balance is too low/i.test(message)) {
    return 'The Claude account is out of credit, so the Brain cannot answer. The owner adds credit at console.anthropic.com › Plans & Billing; answers work again straight after.';
  }
  if (/invalid x-api-key|authentication_error/i.test(message)) {
    return 'Claude did not accept the API key. The owner checks ANTHROPIC_API_KEY in Supabase › Edge Functions › Secrets.';
  }
  if (/overloaded|rate_limit/i.test(message)) return 'Claude is busy right now. Try again in a minute.';
  return null;
}
