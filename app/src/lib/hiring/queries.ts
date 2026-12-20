/** Reading and changing hiring data. Everything here is private to the owner and the hiring team. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../auth';
import type {
  HiringApplication,
  HiringCandidate,
  HiringDecision,
  HiringEvent,
  HiringL1,
  HiringMember,
  HiringPosition,
  HiringProfileKind,
  HiringQuestion,
  HiringStage,
  HiringValues,
  HiringValuesItem,
} from '../database.types';
import { supabase } from '../supabase';

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

const bySort = <T extends { sort: number; code?: string; title?: string }>(a: T, b: T) =>
  a.sort - b.sort || (a.code ?? a.title ?? '').localeCompare(b.code ?? b.title ?? '');

/** Can I open the hiring desk? The owner always can; others once the owner adds them. */
export function useHiringAccess() {
  const { session, isOwner } = useAuth();
  const q = useQuery({
    queryKey: ['hiring', 'access', session?.user.id],
    enabled: !!session && !isOwner,
    staleTime: 5 * 60_000,
    queryFn: async () => unwrap(await supabase.rpc('hiring_am_member')) as boolean,
  });
  return { allowed: isOwner || q.data === true, loading: !isOwner && q.isLoading };
}

export function usePositions() {
  return useQuery({
    queryKey: ['hiring', 'positions'],
    queryFn: async () => (unwrap(await supabase.from('hiring_positions').select('*')) as HiringPosition[]).sort(bySort),
  });
}

export function usePosition(id: string | undefined) {
  return useQuery({
    queryKey: ['hiring', 'position', id],
    enabled: !!id,
    queryFn: async () => unwrap(await supabase.from('hiring_positions').select('*').eq('id', id!).single()) as HiringPosition,
  });
}

/** The questions asked for a position: the universal ones first, then the position's own. */
export function useQuestions(positionId: string | undefined, includeInactive = false) {
  return useQuery({
    queryKey: ['hiring', 'questions', positionId ?? 'universal', includeInactive],
    queryFn: async () => {
      let q = supabase.from('hiring_questions').select('*');
      q = positionId ? q.or(`position_id.is.null,position_id.eq.${positionId}`) : q.is('position_id', null);
      const rows = unwrap(await q) as HiringQuestion[];
      const keep = includeInactive ? rows : rows.filter((r) => r.active);
      const universal = keep.filter((r) => !r.position_id).sort(bySort);
      const own = keep.filter((r) => r.position_id).sort(bySort);
      return [...universal, ...own];
    },
  });
}

export function useQuestion(id: string | undefined) {
  return useQuery({
    queryKey: ['hiring', 'question', id],
    enabled: !!id,
    queryFn: async () => unwrap(await supabase.from('hiring_questions').select('*').eq('id', id!).single()) as HiringQuestion,
  });
}

/** The values-test fields the pipeline cards need (no answers or written text). */
export type ValuesBrief = Pick<HiringValues, 'application_id' | 'started_at' | 'submitted_at' | 'pct' | 'verdict' | 'integrity' | 'terminated'>;
export type PipelineRow = HiringApplication & { candidate: HiringCandidate; l1: HiringL1 | null; values: ValuesBrief | null };

export function usePipeline(enabled = true) {
  return useQuery({
    queryKey: ['hiring', 'pipeline'],
    enabled,
    queryFn: async () => {
      const apps = unwrap(await supabase.from('hiring_applications').select('*').order('updated_at', { ascending: false })) as HiringApplication[];
      if (!apps.length) return [] as PipelineRow[];
      const cands = unwrap(await supabase.from('hiring_candidates').select('*').in('id', [...new Set(apps.map((a) => a.candidate_id))])) as HiringCandidate[];
      const ids = apps.map((a) => a.id);
      const [l1, vals] = await Promise.all([
        supabase.from('hiring_l1').select('*').in('application_id', ids).then(unwrap) as Promise<HiringL1[]>,
        supabase
          .from('hiring_values')
          .select('application_id, started_at, submitted_at, pct, verdict, integrity, terminated')
          .in('application_id', ids)
          .then(unwrap) as Promise<ValuesBrief[]>,
      ]);
      const cMap = new Map(cands.map((c) => [c.id, c]));
      const lMap = new Map(l1.map((l) => [l.application_id, l]));
      const vMap = new Map(vals.map((v) => [v.application_id, v]));
      return apps
        .filter((a) => cMap.has(a.candidate_id))
        .map((a) => ({ ...a, candidate: cMap.get(a.candidate_id)!, l1: lMap.get(a.id) ?? null, values: vMap.get(a.id) ?? null }));
    },
  });
}

export function useApplication(id: string | undefined) {
  return useQuery({
    queryKey: ['hiring', 'application', id],
    enabled: !!id,
    queryFn: async () => {
      const app = unwrap(await supabase.from('hiring_applications').select('*').eq('id', id!).single()) as HiringApplication;
      const [candidate, l1, events, others, values] = await Promise.all([
        supabase.from('hiring_candidates').select('*').eq('id', app.candidate_id).single().then(unwrap) as Promise<HiringCandidate>,
        supabase.from('hiring_l1').select('*').eq('application_id', app.id).maybeSingle().then((r) => (r.error ? Promise.reject(new Error(r.error.message)) : (r.data as HiringL1 | null))),
        supabase.from('hiring_events').select('*').eq('application_id', app.id).order('at', { ascending: false }).then(unwrap) as Promise<HiringEvent[]>,
        supabase.from('hiring_applications').select('*').eq('candidate_id', app.candidate_id).neq('id', app.id).then(unwrap) as Promise<HiringApplication[]>,
        supabase.from('hiring_values').select('*').eq('application_id', app.id).maybeSingle().then((r) => (r.error ? Promise.reject(new Error(r.error.message)) : (r.data as HiringValues | null))),
      ]);
      return { app, candidate, l1, events, others, values };
    },
  });
}

/** The values-test questions (same for every position), to read a result against. */
export function useValuesItems(enabled = true) {
  return useQuery({
    queryKey: ['hiring', 'values-items'],
    enabled,
    staleTime: 10 * 60_000,
    queryFn: async () => (unwrap(await supabase.from('hiring_values_items').select('*')) as HiringValuesItem[]).sort((a, b) => a.sort - b.sort),
  });
}

/** A short-lived link to open a candidate's CV from the private bucket. */
export async function cvLink(path: string) {
  const r = await supabase.storage.from('hiring-cv').createSignedUrl(path, 300);
  if (r.error || !r.data) throw new Error(r.error?.message ?? 'Could not open the CV.');
  return r.data.signedUrl;
}

export function useHiringMembers(enabled = true) {
  return useQuery({
    queryKey: ['hiring', 'members'],
    enabled,
    queryFn: async () => unwrap(await supabase.from('hiring_members').select('*')) as HiringMember[],
  });
}

// ───────── Changes ─────────
function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['hiring'] });
}

export type NewCandidate = {
  name: string;
  phone: string;
  position: string;
  email?: string;
  city?: string;
  source?: string;
  profile: HiringProfileKind;
  currentCtc?: number | null;
  expectedCtc?: number | null;
  noticeDays?: number | null;
  notes?: string;
};

export function useAddCandidate() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (c: NewCandidate) =>
      unwrap(
        await supabase.rpc('hiring_add_candidate', {
          p_name: c.name,
          p_phone: c.phone,
          p_position: c.position,
          p_email: c.email || null,
          p_city: c.city || null,
          p_source: c.source || null,
          p_profile: c.profile,
          p_current_ctc: c.currentCtc ?? null,
          p_expected_ctc: c.expectedCtc ?? null,
          p_notice_days: c.noticeDays ?? null,
          p_notes: c.notes || null,
        }),
      ) as string,
    onSuccess: done,
  });
}

export function useSetStage() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { app: string; stage: HiringStage; note?: string }) => {
      const r = await supabase.rpc('hiring_set_stage', { p_app: v.app, p_stage: v.stage, p_note: v.note ?? null });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: done,
  });
}

export function useAddNote() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { app: string; note: string; kind?: 'note' | 'message' }) => {
      const r = await supabase.rpc('hiring_add_note', { p_app: v.app, p_note: v.note, p_kind: v.kind ?? 'note' });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: done,
  });
}

export type L1Save = {
  app: string;
  scores: Record<string, number>;
  notes: Record<string, string>;
  knockouts: string[];
  summary: string;
  profile: HiringProfileKind;
  finish?: boolean;
  decision?: HiringDecision | null;
};

export function useSaveL1() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: L1Save) => {
      const r = await supabase.rpc('hiring_save_l1', {
        p_app: v.app,
        p_scores: v.scores,
        p_notes: v.notes,
        p_knockouts: v.knockouts,
        p_summary: v.summary,
        p_finish: !!v.finish,
        p_decision: v.decision ?? null,
        p_profile: v.profile,
      });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    onSuccess: (_d, v) => {
      // A draft save should not reload the call screen under the interviewer's fingers.
      if (v.finish) qc.invalidateQueries({ queryKey: ['hiring'] });
      else qc.invalidateQueries({ queryKey: ['hiring', 'pipeline'] });
    },
  });
}

/** Lets the candidate take the values test again (their phone died, a call came in, ...). */
export function useValuesReset() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (app: string) => {
      const r = await supabase.rpc('hiring_values_reset', { p_application: app });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: done,
  });
}

export function useSavePosition() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { id?: string; patch: Partial<HiringPosition> & { slug?: string; title?: string } }) => {
      const { id: _drop, created_at: _c, updated_at: _u, ...patch } = v.patch as HiringPosition;
      void _drop; void _c; void _u;
      if (v.id) {
        const r = await supabase.from('hiring_positions').update(patch).eq('id', v.id);
        if (r.error) throw new Error(r.error.message);
        return v.id;
      }
      const r = await supabase.from('hiring_positions').insert(patch as typeof patch & { slug: string }).select('id').single();
      if (r.error) throw new Error(r.error.message);
      return r.data.id as string;
    },
    onSuccess: done,
  });
}

export function useSaveQuestion() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { id?: string; patch: Partial<HiringQuestion> }) => {
      const { id: _drop, created_at: _c, updated_at: _u, ...patch } = v.patch as HiringQuestion;
      void _drop; void _c; void _u;
      if (v.id) {
        const r = await supabase.from('hiring_questions').update(patch).eq('id', v.id);
        if (r.error) throw new Error(r.error.message);
        return v.id;
      }
      const r = await supabase.from('hiring_questions').insert(patch).select('id').single();
      if (r.error) throw new Error(r.error.message);
      return r.data.id as string;
    },
    onSuccess: done,
  });
}

export function useSetMember() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { user: string; can_l1: boolean; can_l2: boolean } | { user: string; remove: true }) => {
      if ('remove' in v) {
        const r = await supabase.from('hiring_members').delete().eq('user_id', v.user);
        if (r.error) throw new Error(r.error.message);
        return;
      }
      const r = await supabase.from('hiring_members').upsert({ user_id: v.user, can_l1: v.can_l1, can_l2: v.can_l2 });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: done,
  });
}

// ───────── Reference library (owner only, private bucket) ─────────
export type ReferenceFile = { name: string; title: string; group: string; size: number };

export function useReferenceFiles(enabled: boolean) {
  return useQuery({
    queryKey: ['hiring', 'reference'],
    enabled,
    queryFn: async () => {
      const out: ReferenceFile[] = [];
      for (const folder of ['bibles', 'guides']) {
        const rows = unwrap(await supabase.storage.from('hiring-reference').list(folder, { limit: 200, sortBy: { column: 'name', order: 'asc' } }));
        for (const r of rows) {
          if (!r.name || r.name.startsWith('.')) continue;
          out.push({ name: `${folder}/${r.name}`, title: titleOf(r.name), group: folder, size: (r.metadata as { size?: number } | null)?.size ?? 0 });
        }
      }
      return out;
    },
  });
}

export function useReferenceText(name: string | undefined) {
  return useQuery({
    queryKey: ['hiring', 'reference', name],
    enabled: !!name,
    staleTime: Infinity,
    queryFn: async () => {
      const blob = unwrap(await supabase.storage.from('hiring-reference').download(name!));
      return await blob.text();
    },
  });
}

function titleOf(file: string) {
  return file
    .replace(/\.(html?|md|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}
