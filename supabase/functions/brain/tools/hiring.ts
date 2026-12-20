// Hiring: who is waiting for which step, and how hiring is going.
//
// hiring_queue reads AS the person asking, so only the owner and the hiring team get rows.
// hiring_overview is owner only (it compares interviewers). Names and stages only: never a
// candidate's phone, email, pay, test answers or call notes.
import { type BrainTool, NO_INPUT, type ToolContext } from './types.ts';

async function rpc<T>(ctx: ToolContext, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await ctx.db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

const STAGE: Record<string, string> = {
  new: 'new', values: 'values test', l1: 'L1 call', l2: 'round 2', offer: 'offer', hired: 'hired', hold: 'on hold',
};

type QueueRow = {
  candidate: string; position_title: string; stage: string; days_in_pipeline: number; days_since_update: number;
  next_step: string | null; assigned_to: string | null; l1_band: string | null; l1_score: number | null;
  round2_band: string | null; round2_decision: string | null; offer_status: string | null; joining: string | null;
};

const hiringTools: BrainTool[] = [
  {
    name: 'hiring_queue',
    description:
      'Open candidates and the next step for each: stage (new, values test, L1 call, round 2, offer, on hold, recently hired), days since they applied, days since anything changed, who the candidate is assigned to, L1 band and score, round 2 band and decision, offer status and joining date. Use for "who is waiting for an L1 call?", "who needs an offer?", "who joins this month?". Empty if the person asking is not on the hiring team.',
    input_schema: NO_INPUT,
    run: async (_i, ctx) => {
      const rows = (await rpc<QueueRow[]>(ctx, 'brain_hiring_queue')) ?? [];
      if (!rows.length) return { note: 'No open candidates, or you are not on the hiring team.' };
      return rows.map((r) => ({
        candidate: r.candidate, position: r.position_title, stage: STAGE[r.stage] ?? r.stage,
        days_since_applied: r.days_in_pipeline, days_since_last_change: r.days_since_update, next_step: r.next_step,
        assigned_to: r.assigned_to, l1: r.l1_band ? `${r.l1_band} (${Math.round(r.l1_score ?? 0)})` : null,
        round2: r.round2_band ? `${r.round2_band}${r.round2_decision ? `, ${r.round2_decision}` : ''}` : null,
        offer: r.offer_status, joining: r.joining,
      }));
    },
  },
  {
    name: 'hiring_overview',
    description:
      'How hiring is going over a period: the funnel (applied → values test → L1 call → passed L1 → round 2 → offer → hired), candidates per source with how many passed L1 and were hired, median days to the first call, from L1 to round 2, for an offer answer and to hire, how many are waiting on us at each step, interviewer consistency (calls, average score, % passed, how often the owner agreed at round 2) and the values test results. Optional position title and days (default 90; 0 = all time).',
    roles: ['owner'],
    input_schema: {
      type: 'object',
      properties: {
        position: { type: 'string', description: 'Position title, e.g. "Sales Executive". Leave out for all positions.' },
        days: { type: 'integer', minimum: 0, maximum: 3650, description: 'Look back this many days. 0 = all time. Default 90.' },
      },
      additionalProperties: false,
    },
    run: async (input, ctx) => {
      let position: string | null = null;
      if (input.position) {
        const { data, error } = await ctx.db.from('hiring_positions').select('id, title').ilike('title', `%${String(input.position).replace(/[%_]/g, '')}%`).limit(1);
        if (error) throw new Error(error.message);
        if (!data?.length) return { note: `No position called "${input.position}".` };
        position = data[0].id;
      }
      const days = Number.isFinite(input.days) ? Number(input.days) : 90;
      return { period: days ? `last ${days} days` : 'all time', ...(await rpc<Record<string, unknown>>(ctx, 'hiring_insights', { p_position: position, p_days: days })) };
    },
  },
];

export default hiringTools;
