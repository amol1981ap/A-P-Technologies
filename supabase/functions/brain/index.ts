// Business Brain endpoint for the Control Centre app.
//
//   POST { action: 'ask', question, history }  -> answer, tools used, proposed changes, cost
//   POST { action: 'brief' }                   -> the daily brief for the person's role
//   POST { action: 'confirm', id }             -> runs one proposed change, once
//   POST { action: 'cancel', id }              -> drops a proposed change
//   POST { action: 'analyse', lead_ids? }      -> the Analyst reads leads (owner and sales)
//
// Who is asking always comes from the signed-in session, never from the request body.
// Business data is read with a client signed in AS that person; the service key is used only
// for the Brain's own tables (profile, proposed changes, log, lead reads).
import { adminClient, bearer, corsHeaders, json, userClient } from '../_shared/common.ts';
import { analyseLeads } from './analyst.ts';
import { ask, BRIEF_QUESTION, BrainError, cancel, confirm, type Turn } from './brain.ts';
import { claudeProblem, MAX_QUESTION_CHARS, MissingKeyError } from './config.ts';
import type { Person, Role, ToolContext } from './tools/types.ts';

type Body =
  | { action: 'ask'; question: string; history?: Turn[] }
  | { action: 'brief' }
  | { action: 'confirm'; id: string }
  | { action: 'cancel'; id: string }
  | { action: 'analyse'; lead_ids?: string[] };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const admin = adminClient();
  const token = bearer(req);
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth?.user) return json({ error: 'Sign in again.' }, 401);

  const { data: profile } = await admin.from('profiles').select('full_name, role, active').eq('id', auth.user.id).single();
  if (!profile?.active) return json({ error: 'Your account is not active yet.' }, 403);
  const me: Person = { id: auth.user.id, name: profile.full_name || 'Team member', role: profile.role as Role };
  const ctx: ToolContext = { db: userClient(token), me };

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }

  const started = Date.now();
  try {
    switch (body.action) {
      case 'ask':
      case 'brief': {
        const question = body.action === 'brief' ? BRIEF_QUESTION[me.role] : String(body.question ?? '').trim().slice(0, MAX_QUESTION_CHARS);
        if (!question) return json({ error: 'Ask a question.' }, 400);
        const history = body.action === 'ask' && Array.isArray(body.history) ? body.history : [];
        const answer = await ask(question, { ctx, admin, profile: await businessProfile(admin), history });
        await log(admin, {
          user_id: me.id, kind: body.action, question: body.action === 'brief' ? 'Daily brief' : question, answer: answer.answer,
          tools: answer.tools, model: answer.model, cost_usd: answer.cost_usd, ms: Date.now() - started,
        });
        return json(answer);
      }
      case 'confirm':
      case 'cancel': {
        if (!UUID_RE.test(String(body.id))) return json({ error: 'Unknown change.' }, 400);
        return json(body.action === 'confirm' ? await confirm(body.id, ctx, admin) : await cancel(body.id, ctx, admin));
      }
      case 'analyse': {
        if (me.role !== 'owner' && me.role !== 'sales') return json({ error: 'Only the owner and sales can read leads.' }, 403);
        const ids = Array.isArray(body.lead_ids) ? body.lead_ids.filter((id) => UUID_RE.test(String(id))) : undefined;
        const result = await analyseLeads(ctx, admin, ids);
        await log(admin, {
          user_id: me.id, kind: 'analyse', question: `Read ${result.leads} lead(s)`, answer: `${result.done} read, ${result.failed} failed`,
          tools: [], model: result.model, cost_usd: result.cost_usd, ms: Date.now() - started, ok: result.failed === 0,
        });
        return json(result);
      }
      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    if (e instanceof BrainError || e instanceof MissingKeyError) return json({ error: e.message }, 400);
    console.error(`brain ${body.action}: ${(e as Error).message}`);
    await log(admin, { user_id: me.id, kind: body.action === 'analyse' ? 'analyse' : body.action === 'brief' ? 'brief' : 'ask',
      question: body.action === 'ask' ? String(body.question ?? '').slice(0, 500) : body.action, answer: (e as Error).message.slice(0, 500),
      tools: [], model: null, cost_usd: 0, ms: Date.now() - started, ok: false });
    const known = claudeProblem((e as Error).message);
    return json({ error: known ?? 'The Brain could not answer just now. Try again in a minute.' }, known ? 503 : 500);
  }
});

/** The owner's business profile from the database (edited in the app). */
async function businessProfile(admin: ReturnType<typeof adminClient>): Promise<string> {
  const { data } = await admin.from('brain_profile').select('profile').eq('id', 1).maybeSingle();
  return data?.profile?.trim() || 'No business profile has been written yet.';
}

type LogRow = {
  user_id: string; kind: 'ask' | 'brief' | 'analyse'; question: string; answer: string; tools: string[];
  model: string | null; cost_usd: number; ms: number; ok?: boolean;
};

async function log(admin: ReturnType<typeof adminClient>, row: LogRow) {
  const { error } = await admin.from('brain_log').insert({ ...row, cost_usd: Number(row.cost_usd.toFixed(5)) });
  if (error) console.error(`brain log: ${error.message}`);
}
