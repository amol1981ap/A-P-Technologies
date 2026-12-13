// Sales: leads, calls, quotes and follow-ups.
// Pattern for every department: overview (the numbers) -> find (a filtered list) -> get (one record
// in full) -> a few write tools that only run after the person presses Confirm.
import { personLabel } from './growth.ts';
import { type BrainTool, DATE, day, LIMIT, NO_INPUT, rpc, type ToolContext, UUID } from './types.ts';

const STAGES = ['new', 'contacted', 'quoted', 'not_now', 'won', 'lost'];
const SOURCES = ['instagram', 'facebook', 'whatsapp', 'website', 'indiamart', 'referral', 'phone', 'walk_in', 'other'];
const STAGE_WORDS = 'Stages: new, contacted ("Talking"), quoted ("Quote sent"), not_now, won, lost.';

/** "Jayesh Goti (Alumen India)" for the Confirm button. Throws if the person can't see the lead. */
export async function leadLabel(ctx: ToolContext, id: string): Promise<string> {
  const { data } = await ctx.db.from('leads').select('contact_name, company').eq('id', id).maybeSingle();
  if (!data) throw new Error('No lead with that id that this person can see. Use find_leads to get the right id.');
  return data.company ? `${data.contact_name} (${data.company})` : data.contact_name;
}

const tools: BrainTool[] = [
  {
    name: 'sales_overview',
    description:
      'Sales numbers right now: leads in each stage, new leads never called, follow-ups due today and overdue, open quotes (count, value, nudges due), this month\'s new leads, quotes, wins and losses, calls today, leads by source and score, and prospects. Start here for any sales question.',
    input_schema: NO_INPUT,
    run: rpc('brain_sales_overview'),
  },
  {
    name: 'find_leads',
    description:
      `List leads with filters. Each lead has stage, score, source, campaign, owner (salesperson), project, location, quantity, next follow-up, next step, when last called, and the AI read (heat, summary, next step, risk) if one exists. Newest activity first. ${STAGE_WORDS}`,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        stage: { type: 'string', enum: STAGES },
        score: { type: 'string', enum: ['hot', 'warm', 'cold'], description: 'The rule-based score from the enquiry form.' },
        heat: { type: 'string', enum: ['hot', 'warm', 'cold'], description: 'Heat from the AI read of calls and notes.' },
        source: { type: 'string', enum: SOURCES },
        owner: { type: 'string', description: 'Salesperson name, or "unassigned".' },
        overdue_only: { type: 'boolean', description: 'Only open leads whose follow-up date has passed.' },
        never_called: { type: 'boolean', description: 'Only leads nobody has called yet.' },
        text: { type: 'string', description: 'Words to look for in name, company, project, place, quantity, notes or campaign.' },
        limit: LIMIT,
      },
    },
    run: rpc('brain_find_leads'),
  },
  {
    name: 'get_lead',
    description:
      'One lead in full: details and notes, the customer company, every call (outcome, note, next step), stage history, quotes with value and items, and the AI read.',
    input_schema: { type: 'object', additionalProperties: false, required: ['id'], properties: { id: UUID } },
    run: rpc('brain_get_lead'),
  },
  {
    name: 'find_quotes',
    description:
      'Quotations with customer, value incl. GST, metres, who made it, days since sent and follow-ups done (nudges are due on day 3, 7 and 12 after sending). Default: quotes sent and waiting for an answer.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: { type: 'string', enum: ['draft', 'sent', 'accepted', 'rejected', 'expired'] },
        nudge_due_only: { type: 'boolean', description: 'Only sent quotes whose next follow-up nudge is due.' },
        owner: { type: 'string', description: 'Name of the person who made the quote.' },
        limit: LIMIT,
      },
    },
    run: rpc('brain_find_quotes'),
  },

  // ───────── Changes: proposed by the Brain, run only after Confirm ─────────
  {
    name: 'set_follow_up',
    description: 'Set when to follow up a lead next and what to do then.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['lead', 'date', 'next_step'],
      properties: { lead: UUID, date: DATE, next_step: { type: 'string', description: 'What to do, under 12 words.' } },
    },
    write: { describe: async (i, ctx) => `Follow up ${await leadLabel(ctx, i.lead)} on ${day(i.date)}: ${i.next_step}` },
    run: rpc('brain_set_follow_up'),
  },
  {
    name: 'move_lead',
    description: `Move a lead to another stage, with the reason (saved in the lead's notes). A reason is required for lost. ${STAGE_WORDS}`,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['lead', 'status', 'reason'],
      properties: { lead: UUID, status: { type: 'string', enum: STAGES }, reason: { type: 'string' } },
    },
    write: {
      describe: async (i, ctx) => `Move ${await leadLabel(ctx, i.lead)} to "${i.status.replace('_', ' ')}"${i.reason ? ` (${i.reason})` : ''}`,
    },
    run: rpc('brain_move_lead'),
  },
  {
    name: 'assign_lead',
    description: 'Give a lead to a salesperson by name.',
    roles: ['owner'],
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['lead', 'person'],
      properties: { lead: UUID, person: { type: 'string', description: "The salesperson's name." } },
    },
    write: { describe: async (i, ctx) => `Give ${await leadLabel(ctx, i.lead)} to ${await personLabel(ctx, i.person)}` },
    run: rpc('brain_assign_lead'),
  },
];

export default tools;
