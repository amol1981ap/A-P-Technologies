// What a Brain tool is, and the safety rules every tool call goes through.
//
// A tool is a small, named function over Control Centre's data: "sales_overview", "find_leads",
// "unpaid_invoices". Claude never sees the database. It sees only tool names and descriptions,
// picks one, and reads what comes back. So the tools ARE the Brain's knowledge and its limits.
//
// Rule 1 · Who sees what. Every tool runs through `ctx.db`, a client signed in AS the person
//          asking. The database's row rules decide what comes back, exactly as in the app.
// Rule 2 · Privacy. The SQL behind each tool leaves out phones, emails, addresses and bank
//          details; redact() below is a second net for anything typed into a free-text note.
// Rule 3 · Read vs write. A tool with `write` never runs from the Brain directly. The Brain can
//          only propose it; the person presses Confirm in the app, and it runs once.
import type Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { MAX_TOOL_RESULT_CHARS } from '../config.ts';

export type Role = 'owner' | 'sales' | 'despatch' | 'factory';
export type Person = { id: string; name: string; role: Role };
export type ToolContext = { db: SupabaseClient; me: Person };

// deno-lint-ignore no-explicit-any
type Input = Record<string, any>;

export type BrainTool = {
  /** snake_case, unique across all departments. */
  name: string;
  /** When to use it and what comes back. Claude chooses tools from this text alone. */
  description: string;
  input_schema: Anthropic.Tool.InputSchema;
  /** Only these roles get the tool, on top of the department rule. Leave out for "everyone in the department". */
  roles?: Role[];
  /**
   * For tools that change data. `describe` checks the input and returns the sentence shown on the
   * Confirm button (it may read data to name the lead or invoice). It throws if the change can't happen.
   */
  write?: { describe: (input: Input, ctx: ToolContext) => Promise<string> };
  run: (input: Input, ctx: ToolContext) => Promise<unknown>;
};

/**
 * Most tools are one database function. This builds the `run` for one: input keys become the
 * function's p_ arguments ({ stage: 'new' } -> { p_stage: 'new' }), and errors come back in
 * plain words the Brain can read and explain.
 */
export function rpc(fn: string) {
  return async (input: Input, ctx: ToolContext) => {
    const args = Object.fromEntries(
      Object.entries(input ?? {})
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => [`p_${k}`, v]),
    );
    const { data, error } = await ctx.db.rpc(fn, args);
    if (error) throw new Error(error.message);
    return data;
  };
}

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /\+?\d[\d\s-]{8,}\d/g;
const PRIVATE_KEYS = /^(phone|mobile|whatsapp|email|gstin|address|bank_.*|site_address)$/i;

/** Second safety net: removes anything that looks like an email or phone number. */
export function redact(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .replace(EMAIL, '[email hidden]')
      .replace(PHONE, (m) => (m.replace(/\D/g, '').length >= 10 ? '[phone hidden]' : m));
  }
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).filter(([k]) => !PRIVATE_KEYS.test(k)).map(([k, v]) => [k, redact(v)]),
    );
  }
  return value;
}

/** Tool definitions in the shape the Claude API wants. Sorted, so the cached prefix stays identical. */
export function forClaude(tools: BrainTool[]): Anthropic.Tool[] {
  return [...tools]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, description, input_schema, write }) => ({
      name,
      description: write
        ? `${description} (Changes data: calling this only PROPOSES the change. The person must press Confirm in the app.)`
        : description,
      input_schema,
    }));
}

/** Runs a read tool and returns redacted JSON text for Claude. */
export async function runTool(tool: BrainTool, input: unknown, ctx: ToolContext): Promise<string> {
  const out = await tool.run((input ?? {}) as Input, ctx);
  const text = JSON.stringify(redact(out ?? null));
  return text.length > MAX_TOOL_RESULT_CHARS
    ? `${text.slice(0, MAX_TOOL_RESULT_CHARS)} ... [cut short: ask a narrower question or use a filter]`
    : text;
}

/** "2026-12-14" -> "14 Dec" for the Confirm button. Anything else comes back as it was. */
export function day(iso: unknown): string {
  const s = String(iso ?? '');
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00Z`) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : s;
}

/** Shared bits of input schema. */
export const NO_INPUT: Anthropic.Tool.InputSchema = { type: 'object', properties: {}, additionalProperties: false };
export const LIMIT = { type: 'integer', minimum: 1, maximum: 100, description: 'How many to return. Default 20.' };
export const DATE = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'YYYY-MM-DD' };
export const UUID = { type: 'string', description: 'The id from a find_ or get_ tool result.' };
