/**
 * The Business Brain from the app's side. The Brain itself runs in the `brain` edge function
 * (supabase/functions/brain); this file only talks to it and reads its tables.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AppRole, BrainLog, LeadRead } from './database.types';
import { callFunction, supabase } from './supabase';

export type BrainTurn = { role: 'user' | 'assistant'; text: string };
export type BrainProposal = { id: string; summary: string };
export type BrainAnswer = { answer: string; tools: string[]; proposals: BrainProposal[]; cost_usd: number; model: string };
export type AnalyseResult = { leads: number; done: number; failed: number; cost_usd: number };

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

/** One question. `history` is the chat so far, so follow-ups like "and last month?" work. */
export function askBrain(question: string, history: BrainTurn[]) {
  return callFunction<BrainAnswer>('brain', { action: 'ask', question, history });
}

/** Today's brief, written for the person's role. */
export function brainBrief() {
  return callFunction<BrainAnswer>('brain', { action: 'brief' });
}

/** Runs a change the Brain proposed. Everything it could touch is refreshed afterwards. */
export function useConfirmChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => callFunction<{ done: string }>('brain', { action: 'confirm', id }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useCancelChange() {
  return useMutation({ mutationFn: (id: string) => callFunction('brain', { action: 'cancel', id }) });
}

/** The Analyst: reads the given leads, or every lead whose read is out of date. */
export function useAnalyseLeads() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (leadIds?: string[]) => callFunction<AnalyseResult>('brain', { action: 'analyse', lead_ids: leadIds }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lead-read'] }),
  });
}

export function useLeadRead(leadId: string | undefined) {
  return useQuery({
    queryKey: ['lead-read', leadId],
    enabled: !!leadId,
    queryFn: async (): Promise<LeadRead | null> =>
      unwrap(await supabase.from('lead_reads').select('*').eq('lead_id', leadId!).maybeSingle()) ?? null,
  });
}

/** The page about the business that goes into every question. Owner only. */
export function useBrainProfile() {
  return useQuery({
    queryKey: ['brain-profile'],
    queryFn: async () => unwrap(await supabase.from('brain_profile').select('*').eq('id', 1).single()),
  });
}

export function useSaveBrainProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ profile, by }: { profile: string; by: string }) =>
      unwrap(await supabase.from('brain_profile').update({ profile, updated_by: by }).eq('id', 1).select().single()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brain-profile'] }),
  });
}

export type BrainUsage = { questions: number; briefs: number; reads: number; failed: number; costUsd: number; byPerson: { userId: string; count: number; costUsd: number }[] };

/** This month's use of the Brain. The owner sees everyone's; others see their own. */
export function useBrainUsage() {
  return useQuery({
    queryKey: ['brain-usage'],
    queryFn: async (): Promise<BrainUsage> => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const rows = unwrap(
        await supabase.from('brain_log').select('user_id, kind, ok, cost_usd').gte('created_at', from).limit(5000),
      ) as Pick<BrainLog, 'user_id' | 'kind' | 'ok' | 'cost_usd'>[];
      const people = new Map<string, { count: number; costUsd: number }>();
      for (const r of rows) {
        const p = people.get(r.user_id) ?? { count: 0, costUsd: 0 };
        p.count++;
        p.costUsd += Number(r.cost_usd);
        people.set(r.user_id, p);
      }
      return {
        questions: rows.filter((r) => r.kind === 'ask').length,
        briefs: rows.filter((r) => r.kind === 'brief').length,
        reads: rows.filter((r) => r.kind === 'analyse').length,
        failed: rows.filter((r) => !r.ok).length,
        costUsd: rows.reduce((s, r) => s + Number(r.cost_usd), 0),
        byPerson: [...people].map(([userId, v]) => ({ userId, ...v })).sort((a, b) => b.costUsd - a.costUsd),
      };
    },
  });
}

/** Starter questions, by role. Each one maps to tools the role can use. */
export const SUGGESTED: Record<AppRole, string[]> = {
  owner: [
    'Who owes us money, and who should I call first?',
    'Which leads are going cold, and what should we do?',
    'How is each salesperson doing this week?',
    'Which source brings leads that actually buy?',
    'Any late orders or stock problems?',
  ],
  sales: [
    'Which 5 leads should I call first today?',
    'Which of my quotes need a follow-up?',
    'What are my overdue follow-ups?',
    'How am I doing against 40 calls a day?',
  ],
  despatch: ['Which orders are late or due this week?', 'What is ready to go out?', 'What are my open tasks?'],
  factory: ['Do we have enough roving and resin?', 'How was production and scrap this week?', 'Which products are below reorder level?'],
};

export const HEAT_LABEL = { hot: 'Hot', warm: 'Warm', cold: 'Cold' } as const;
export const RISK_LABEL = { low: 'Low risk', medium: 'Some risk', high: 'High risk' } as const;

/** "$0.0123" for tiny amounts, "$1.20" otherwise. */
export function formatUsd(n: number) {
  return `$${n < 0.1 ? n.toFixed(4) : n.toFixed(2)}`;
}
