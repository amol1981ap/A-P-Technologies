// Marketing and the team: where leads come from, and how each person is doing.
import { type BrainTool, DATE, day, rpc, type ToolContext } from './types.ts';

/** The one active team member whose name matches, or a plain error. */
export async function personLabel(ctx: ToolContext, name: string): Promise<string> {
  const { data } = await ctx.db.from('profiles').select('full_name').eq('active', true).ilike('full_name', `%${name.trim()}%`);
  if (!data?.length) throw new Error(`Nobody on the team is called "${name}".`);
  if (data.length > 1) throw new Error(`More than one person matches "${name}": ${data.map((p) => p.full_name).join(', ')}.`);
  return data[0].full_name;
}

export const marketingTools: BrainTool[] = [
  {
    name: 'marketing_overview',
    description:
      'Where leads come from: per source (Facebook, Instagram, website, IndiaMART, WhatsApp, referral...) the leads, hot leads, wins, spend and cost per lead; per ad campaign the leads, hot leads and wins; and spend by month.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: { months: { type: 'integer', minimum: 1, maximum: 12, description: 'How many months back, this month included. Default 3.' } },
    },
    run: rpc('brain_marketing_overview'),
  },
];

export const teamTools: BrainTool[] = [
  {
    name: 'team_overview',
    description:
      'The team for today, this week or this month: calls, connected calls, quotes sent, orders won and points per person (call 1, connected 2, quote 10, order 50; target 40 calls a day), open and overdue leads per person, who sent today\'s day report, and open tasks per person.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: { period: { type: 'string', enum: ['today', 'week', 'month'], description: 'Default week.' } },
    },
    run: rpc('brain_team_overview'),
  },
  {
    name: 'add_task',
    description: 'Give a team member a task with an optional due date.',
    roles: ['owner'],
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['person', 'title'],
      properties: {
        person: { type: 'string', description: "The team member's name." },
        title: { type: 'string', description: 'The task, under 12 words.' },
        due: DATE,
        detail: { type: 'string' },
      },
    },
    write: { describe: async (i, ctx) => `Task for ${await personLabel(ctx, i.person)}: ${i.title}${i.due ? ` (by ${day(i.due)})` : ''}` },
    run: rpc('brain_add_task'),
  },
];
