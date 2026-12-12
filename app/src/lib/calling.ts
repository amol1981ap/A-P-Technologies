import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { CONNECTED, SALES, daysAgo, salesDay } from '@/constants/sales';

import type { CallOutcome, Lead, LeadCall, LeadScore, LeadStageChange } from './database.types';
import { supabase } from './supabase';

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

// ───────── Today's calling list ─────────

export type QueueReason = 'overdue' | 'due' | 'new' | 'talking';
export type QueueItem = { lead: Lead; reason: QueueReason; chip: string; tone: 'attention' | 'calm' | 'neutral'; detail: string };

const HEAT: Record<LeadScore, number> = { hot: 0, warm: 1, cold: 2 };
const heat = (l: Lead) => (l.score ? HEAT[l.score] : 1);
const oldestFirst = (a: Lead, b: Lead) => a.created_at.localeCompare(b.created_at);

function place(l: Lead) {
  return [l.company && l.company !== l.contact_name ? l.company : null, l.location].filter(Boolean).join(' · ');
}

/**
 * Who to call, in order: overdue, due today (including "send quote"), new leads never contacted,
 * then people we are talking to with no next date. "Not now" stays hidden until its date.
 * Won and lost leads never show. Within a group: hotter first, then the oldest lead.
 */
export function callQueue(leads: Lead[]): QueueItem[] {
  const today = salesDay();
  const open = leads.filter((l) => l.status !== 'won' && l.status !== 'lost' && !!l.phone);
  const used = new Set<string>();
  const items: QueueItem[] = [];
  const add = (l: Lead, reason: QueueReason, chip: string, tone: QueueItem['tone'], detail: string) => {
    if (used.has(l.id)) return;
    used.add(l.id);
    items.push({ lead: l, reason, chip, tone, detail });
  };
  const byHeat = (a: Lead, b: Lead) => heat(a) - heat(b) || oldestFirst(a, b);
  const why = (l: Lead) => [l.next_step, place(l)].filter(Boolean).join(' · ');

  const dated = open.filter((l) => l.next_follow_up);
  const overdue = dated
    .filter((l) => l.next_follow_up! < today)
    .sort((a, b) => a.next_follow_up!.localeCompare(b.next_follow_up!) || byHeat(a, b));
  for (const l of overdue) {
    const d = daysAgo(l.next_follow_up!);
    add(l, 'overdue', `Overdue ${d} day${d === 1 ? '' : 's'}`, 'attention', why(l));
  }
  for (const l of dated.filter((x) => x.next_follow_up === today).sort(byHeat)) {
    add(l, 'due', l.next_step === 'Send quote' ? 'Send quote' : 'Due today', l.next_step === 'Send quote' ? 'calm' : 'attention', why(l));
  }

  for (const l of open.filter((x) => x.status === 'new' && !x.next_follow_up).sort(byHeat)) {
    add(l, 'new', l.score === 'hot' ? 'New · hot' : 'New', l.score === 'hot' ? 'attention' : 'neutral', place(l) || 'New lead');
  }
  for (const l of open.filter((x) => (x.status === 'contacted' || x.status === 'quoted') && !x.next_follow_up).sort(byHeat)) {
    add(l, 'talking', 'No next step', 'neutral', why(l) || 'Set a next step');
  }
  return items;
}

// ───────── Calls ─────────

/** Start of today in the sales time zone, as an ISO timestamp. */
function startOfSalesDay() {
  const day = salesDay();
  // Offset of the sales time zone from UTC at noon today, e.g. +05:30.
  const noon = new Date(`${day}T12:00:00Z`);
  const local = new Date(noon.toLocaleString('en-US', { timeZone: SALES.timeZone }));
  const offsetMin = Math.round((local.getTime() - noon.getTime()) / 60000);
  return new Date(Date.parse(`${day}T00:00:00Z`) - offsetMin * 60000).toISOString();
}

export function useMyCallsToday(userId: string | undefined) {
  return useQuery({
    queryKey: ['calls', 'today', userId],
    enabled: !!userId,
    queryFn: async () => {
      const rows = unwrap(
        await supabase.from('lead_calls').select('*').eq('called_by', userId!).gte('called_at', startOfSalesDay()).order('called_at', { ascending: false }),
      );
      return { calls: rows.length, connected: rows.filter((r) => CONNECTED.includes(r.outcome)).length };
    },
  });
}

export function useLeadCalls(leadId: string | undefined) {
  return useQuery({
    queryKey: ['calls', 'lead', leadId],
    enabled: !!leadId,
    queryFn: async (): Promise<LeadCall[]> =>
      unwrap(await supabase.from('lead_calls').select('*').eq('lead_id', leadId!).order('called_at', { ascending: false }).limit(50)),
  });
}

export function useStageChanges(leadId: string | undefined) {
  return useQuery({
    queryKey: ['stages', leadId],
    enabled: !!leadId,
    queryFn: async (): Promise<LeadStageChange[]> =>
      unwrap(await supabase.from('lead_stage_changes').select('*').eq('lead_id', leadId!).order('changed_at', { ascending: false }).limit(50)),
  });
}

/** Money received today (owner only; payments are owner-only data). */
export function useCollectedToday(enabled: boolean) {
  return useQuery({
    queryKey: ['payments', 'today'],
    enabled,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('payments').select('amount').eq('received_on', salesDay()));
      return { amount: rows.reduce((s, r) => s + Number(r.amount), 0), count: rows.length };
    },
  });
}

export type LogCallInput = {
  leadId: string;
  outcome: CallOutcome;
  durationSec: number | null;
  tags: string[];
  note: string;
  nextStep: string;
  nextDate: string | null;
};

export function useLogCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (c: LogCallInput) =>
      unwrap(
        await supabase.rpc('log_call', {
          p_lead: c.leadId,
          p_outcome: c.outcome,
          p_duration_sec: c.durationSec,
          p_tags: c.tags,
          p_note: c.note.trim() || null,
          p_next_step: c.nextStep.trim() || null,
          p_next_date: c.nextDate,
        }),
      ),
    onSuccess: () => {
      for (const k of ['leads', 'lead', 'calls', 'stages']) qc.invalidateQueries({ queryKey: [k] });
    },
  });
}
