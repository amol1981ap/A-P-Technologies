import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { IncentiveEntry, IncentiveKind, IncentiveMonth, IncentiveSettings } from './database.types';
import { supabase } from './supabase';

export const KIND_LABEL: Record<IncentiveKind, string> = {
  sales: 'Sales',
  supervisor: 'Supervisor',
  operator: 'Operator',
  quality: 'Quality',
  despatch: 'Despatch',
};

export function useIncentiveSheet(month: string) {
  return useQuery({
    queryKey: ['incentives', month],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('incentive_sheet', { p_month: month });
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

function useSave<T>(fn: (v: T) => PromiseLike<{ error: { message: string } | null }>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: T) => {
      const { error } = await fn(v);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['incentives'] }),
  });
}

export function useSaveEntry() {
  return useSave((v: Pick<IncentiveEntry, 'month' | 'profile_id'> & Partial<IncentiveEntry>) =>
    supabase.from('incentive_entries').upsert({ ...v, updated_at: new Date().toISOString() }),
  );
}

export function useSaveMonth() {
  return useSave((v: Pick<IncentiveMonth, 'month'> & Partial<IncentiveMonth>) =>
    supabase.from('incentive_months').upsert({ ...v, updated_at: new Date().toISOString() }),
  );
}

export function useSetKind() {
  return useSave((v: { profile_id: string; kind: IncentiveKind | null }) =>
    v.kind
      ? supabase.from('incentive_staff').upsert({ profile_id: v.profile_id, kind: v.kind })
      : supabase.from('incentive_staff').delete().eq('profile_id', v.profile_id),
  );
}

export function useSaveRules() {
  return useSave((v: Partial<IncentiveSettings>) => supabase.from('incentive_settings').update(v).eq('id', 1));
}
