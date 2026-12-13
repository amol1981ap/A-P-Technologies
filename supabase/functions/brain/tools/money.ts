// Money: invoices, payments, promised payment dates and what we owe suppliers. Owner only.
import { type BrainTool, DATE, day, LIMIT, NO_INPUT, rpc, type ToolContext, UUID } from './types.ts';

const rupees = (n: number) => `₹${Number(n).toLocaleString('en-IN')}`;

/** "APT/26-27/0004 (Kale Infra)". Throws if the invoice can't be seen. */
async function invoiceLabel(ctx: ToolContext, id: string): Promise<string> {
  const { data } = await ctx.db.from('invoices').select('number, status, parties(name)').eq('id', id).maybeSingle();
  if (!data) throw new Error('No invoice with that id. Use unpaid_invoices to get the right id.');
  if (data.status !== 'issued') throw new Error('That invoice is not issued.');
  const party = (data.parties as { name?: string } | null)?.name;
  return party ? `${data.number} (${party})` : String(data.number);
}

const tools: BrainTool[] = [
  {
    name: 'money_overview',
    description:
      'Money right now: invoiced, collected and still owed on issued invoices, overdue amount, collected this month and last month, invoiced this month, payment promises due today and broken, the 5 biggest balances by customer, and what we owe suppliers. Start here for any money question.',
    input_schema: NO_INPUT,
    run: rpc('brain_money_overview'),
  },
  {
    name: 'unpaid_invoices',
    description:
      'Invoices not fully paid, oldest due date first: customer, total, paid, owed, days overdue, promised payment date and note, reminders sent, and the order stage.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        overdue_only: { type: 'boolean' },
        customer: { type: 'string', description: 'Part of the customer name.' },
        limit: LIMIT,
      },
    },
    run: rpc('brain_unpaid_invoices'),
  },

  // ───────── Changes: run only after Confirm ─────────
  {
    name: 'set_payment_promise',
    description: 'Save the date a customer promised to pay an invoice, with a short note.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['invoice', 'date'],
      properties: { invoice: UUID, date: DATE, note: { type: 'string' } },
    },
    write: { describe: async (i, ctx) => `Save promise: ${await invoiceLabel(ctx, i.invoice)} will be paid on ${day(i.date)}` },
    run: rpc('brain_set_promise'),
  },
  {
    name: 'record_payment',
    description: 'Record money received against an issued invoice.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['invoice', 'amount', 'mode'],
      properties: {
        invoice: UUID,
        amount: { type: 'number', exclusiveMinimum: 0, description: 'Rupees received.' },
        mode: { type: 'string', enum: ['bank_transfer', 'upi', 'cheque', 'cash', 'other'] },
        received_on: { ...DATE, description: 'YYYY-MM-DD. Default today.' },
        reference: { type: 'string', description: 'UTR, cheque number or similar.' },
      },
    },
    write: {
      describe: async (i, ctx) =>
        `Record ${rupees(i.amount)} received by ${String(i.mode).replace('_', ' ')} on ${await invoiceLabel(ctx, i.invoice)}${i.received_on ? ` (${day(i.received_on)})` : ''}`,
    },
    run: rpc('brain_record_payment'),
  },
];

export default tools;
