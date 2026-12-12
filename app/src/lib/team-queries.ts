import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { pointsFor, salesDay, startOfDay } from '@/constants/sales';

import type { DailyReport, Lead, MissedFollowUp, TeamResult } from './database.types';
import { supabase } from './supabase';

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

export type TeamRow = TeamResult & { points: number };

/** Calls, conversations, quotes sent and orders won per person, both days included.
 * The owner gets everyone; a salesperson gets only their own row. */
export function useTeamResults(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ['team', 'results', from, to],
    enabled,
    queryFn: async (): Promise<TeamRow[]> => {
      const rows = unwrap(await supabase.rpc('team_results', { p_from: from, p_to: to })) as TeamResult[];
      return rows.map((r) => ({ ...r, points: pointsFor(r) })).sort((a, b) => b.points - a.points);
    },
  });
}

/** Day reports for one day (owner sees all; others see their own). */
export function useDayReports(day: string, enabled = true) {
  return useQuery({
    queryKey: ['team', 'reports', day],
    enabled,
    queryFn: async () => unwrap(await supabase.from('daily_reports').select('*').eq('day', day)) as DailyReport[],
  });
}

export function useSubmitDayReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: { missed: MissedFollowUp[]; note: string }) =>
      unwrap(await supabase.rpc('submit_day_report', { p_missed: a.missed, p_note: a.note.trim() || null })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] }),
  });
}

/** Follow-ups that were due today or earlier and that this person has not called today. */
export function missedFollowUps(leads: Lead[], userId: string | undefined) {
  if (!userId) return [];
  const today = salesDay();
  const dayStart = startOfDay();
  return leads.filter(
    (l) =>
      l.assigned_to === userId &&
      l.status !== 'won' &&
      l.status !== 'lost' &&
      !!l.next_follow_up &&
      l.next_follow_up <= today &&
      (!l.last_called_at || l.last_called_at < dayStart),
  );
}

/** Money received from a day onwards (owner only: payments are owner-only). */
export function useCollectedSince(day: string, enabled: boolean) {
  return useQuery({
    queryKey: ['payments', 'since', day],
    enabled,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('payments').select('amount').gte('received_on', day));
      return rows.reduce((s, r) => s + Number(r.amount), 0);
    },
  });
}

/** Number of leads moved to Won from a day onwards. */
export function useWonSince(day: string, enabled = true) {
  return useQuery({
    queryKey: ['stages', 'won', day],
    enabled,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('lead_stage_changes').select('lead_id').eq('to_status', 'won').gte('changed_at', startOfDay(day)));
      return new Set(rows.map((r) => r.lead_id)).size;
    },
  });
}
