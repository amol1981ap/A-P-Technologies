// Offline checks for the Brain: no Claude key, no database. Run from supabase/functions:
//   deno test --allow-env brain/brain_test.ts
// Claude and Supabase are replaced by small fakes, so this tests our loop, access rules and
// privacy filter, not the model.
import type Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { ask } from './brain.ts';
import { claudeProblem } from './config.ts';
import { toolsFor } from './tools/registry.ts';
import { day, forClaude, redact, type ToolContext } from './tools/types.ts';

Deno.test('redact hides emails, phone numbers and private fields', () => {
  const out = redact({
    name: 'Jayesh Goti',
    phone: '+91 81604 01748',
    notes: 'Email info@example.com or call 98765 43210 for 120 m',
    nested: [{ email: 'x@y.in', gstin: '27ABCDE1234F1Z5', city: 'Kolhapur' }],
  }) as Record<string, unknown>;
  assertEquals(out.phone, undefined);
  assertEquals(out.notes, 'Email [email hidden] or call [phone hidden] for 120 m');
  assertEquals(out.nested, [{ city: 'Kolhapur' }]);
});

Deno.test('each role gets only its departments and tools', () => {
  const names = (role: Parameters<typeof toolsFor>[0]) => toolsFor(role).map((t) => t.name).sort();
  const owner = names('owner');
  assert(owner.includes('money_overview') && owner.includes('assign_lead') && owner.includes('add_task'));
  const sales = names('sales');
  assert(sales.includes('find_leads') && sales.includes('set_follow_up') && sales.includes('factory_overview'));
  for (const hidden of ['money_overview', 'record_payment', 'marketing_overview', 'assign_lead', 'add_task']) {
    assert(!sales.includes(hidden), `sales must not get ${hidden}`);
  }
  const factory = names('factory');
  assert(!factory.includes('find_leads') && factory.includes('factory_overview') && factory.includes('team_overview'));
  assert(factory.includes('training_progress') && sales.includes('training_scoreboard') && owner.includes('training_weak_spots'));
  assert(owner.includes('hiring_overview') && owner.includes('hiring_queue') && sales.includes('hiring_queue'));
  assert(!sales.includes('hiring_overview') && !factory.includes('hiring_overview'), 'hiring insights are owner only');
});

Deno.test('tool list sent to Claude is sorted and marks changes', () => {
  const defs = forClaude(toolsFor('owner'));
  assertEquals(defs.map((d) => d.name), [...defs.map((d) => d.name)].sort());
  assertStringIncludes(defs.find((d) => d.name === 'record_payment')!.description!, 'only PROPOSES');
});

// ───────── The tool loop, with fakes ─────────

type Call = { fn: string; args: unknown };

function fakeDb(calls: Call[]) {
  return {
    rpc: (fn: string, args: unknown) => {
      calls.push({ fn, args });
      return Promise.resolve({ data: { today: '2026-12-13', note: 'Call Priya on 98765 43210' }, error: null });
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: () => Promise.resolve({ data: { contact_name: 'Priya Patil', company: null }, error: null }) }),
      }),
    }),
  } as unknown as SupabaseClient;
}

function fakeAdmin(saved: unknown[]) {
  return {
    from: () => ({
      insert: (row: unknown) => {
        saved.push(row);
        return { select: () => ({ single: () => Promise.resolve({ data: { id: 'action-1' }, error: null }) }) };
      },
    }),
  } as unknown as SupabaseClient;
}

/** A fake Claude that plays back fixed replies and records what it was sent. */
function fakeClaude(replies: Partial<Anthropic.Beta.BetaMessage>[], sent: Anthropic.Beta.MessageCreateParams[]) {
  return {
    beta: {
      messages: {
        create: (params: Anthropic.Beta.MessageCreateParams) => {
          sent.push(structuredClone(params));
          const r = replies.shift()!;
          return Promise.resolve({
            model: 'claude-sonnet-5-5',
            usage: { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 },
            ...r,
          });
        },
      },
    },
  } as unknown as Anthropic;
}

Deno.test('ask: reads run at once, changes are only proposed, privacy holds', async () => {
  const rpcCalls: Call[] = [];
  const saved: unknown[] = [];
  const sent: Anthropic.Beta.MessageCreateParams[] = [];
  const ctx: ToolContext = { db: fakeDb(rpcCalls), me: { id: 'u1', name: 'Vilas Dhadam', role: 'sales' } };
  const client = fakeClaude([
    {
      stop_reason: 'tool_use',
      content: [
        { type: 'tool_use', id: 't1', name: 'sales_overview', input: {}, caller: { type: 'direct' } },
        { type: 'tool_use', id: 't2', name: 'set_follow_up', input: { lead: 'l1', date: '2026-12-15', next_step: 'Send price' }, caller: { type: 'direct' } },
        { type: 'tool_use', id: 't3', name: 'money_overview', input: {}, caller: { type: 'direct' } },
      ] as Anthropic.Beta.BetaContentBlock[],
    },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Call Priya first.', citations: null }] as Anthropic.Beta.BetaContentBlock[] },
  ], sent);

  const answer = await ask('Who should I call?', { ctx, admin: fakeAdmin(saved), profile: 'PROFILE', client });

  assertEquals(answer.answer, 'Call Priya first.');
  assertEquals(answer.proposals, [{ id: 'action-1', summary: 'Follow up Priya Patil on 15 Dec: Send price' }]);
  // The read tool ran; the write tool did not run, it was parked for Confirm.
  assertEquals(rpcCalls.map((c) => c.fn), ['brain_sales_overview']);
  assertEquals((saved[0] as { tool: string }).tool, 'set_follow_up');

  const results = (sent[1].messages.at(-1)!.content as Anthropic.Beta.BetaToolResultBlockParam[]);
  assertEquals(results.length, 3, 'all tool results go back in one message');
  assertStringIncludes(String(results[0].content), '[phone hidden]');
  assertStringIncludes(String(results[1].content), 'Not done yet');
  assert(results[2].is_error, 'a salesperson has no money tool');

  // Profile is cached, the question carries who is asking, and sales is not offered money tools.
  const system = sent[0].system as Anthropic.Beta.BetaTextBlockParam[];
  assertEquals(system[1].cache_control, { type: 'ephemeral' });
  assertStringIncludes(String(sent[0].messages[0].content), 'role "sales"');
  assert(!sent[0].tools!.some((t) => 'name' in t && t.name === 'money_overview'));
  assert(answer.cost_usd > 0);
});

Deno.test('ask: history is cleaned so it starts with the person and alternates', async () => {
  const sent: Anthropic.Beta.MessageCreateParams[] = [];
  const ctx: ToolContext = { db: fakeDb([]), me: { id: 'u0', name: 'Amol K Patil', role: 'owner' } };
  const client = fakeClaude([{ stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok', citations: null }] as Anthropic.Beta.BetaContentBlock[] }], sent);
  await ask('And this week?', {
    ctx, admin: fakeAdmin([]), profile: 'P', client,
    history: [
      { role: 'assistant', text: 'stray' },
      { role: 'user', text: 'How are sales?' },
      { role: 'assistant', text: 'Slow.' },
      { role: 'assistant', text: 'Two leads.' },
    ],
  });
  const roles = sent[0].messages.map((m) => m.role);
  assertEquals(roles, ['user', 'assistant', 'user']);
  assertEquals(sent[0].messages[1].content, 'Slow.\n\nTwo leads.');
});

Deno.test('dates on the Confirm button read like 14 Dec', () => {
  assertEquals(day('2026-12-14'), '14 Dec');
  assertEquals(day('next week'), 'next week');
  assertEquals(day(undefined), '');
});

Deno.test('training periods are India-time weeks and months', async () => {
  const { periodDates } = await import('./tools/training.ts');
  // Sunday 13 Dec 2026, 8 pm UTC = Monday 14 Dec, 1:30 am in India.
  const late = new Date('2026-12-13T20:00:00Z');
  assertEquals(periodDates('week', late), { from: '2026-12-14', to: '2026-12-14' });
  assertEquals(periodDates('month', late), { from: '2026-12-01', to: '2026-12-14' });
  assertEquals(periodDates('last_month', late), { from: '2026-11-01', to: '2026-11-30' });
  assertEquals(periodDates('week', new Date('2026-12-13T06:00:00Z')), { from: '2026-12-07', to: '2026-12-13' });
});

Deno.test('Claude account problems become plain messages', () => {
  assertStringIncludes(claudeProblem('400 Your credit balance is too low to access the Anthropic API.')!, 'out of credit');
  assertStringIncludes(claudeProblem('401 invalid x-api-key')!, 'ANTHROPIC_API_KEY');
  assertEquals(claudeProblem('something else broke'), null);
});
