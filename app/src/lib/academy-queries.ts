import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { addDaysIso } from './calc';
import type {
  AcademyActivity,
  AcademyAskReply,
  AcademyDoubt,
  AcademyFaq,
  AcademyMostAsked,
  AcademyPersonTime,
  AcademyAssignment,
  AcademyCertificate,
  AcademyLevel,
  AcademyPoint,
  AcademyTransparencyRow,
  AcademyAttemptPayload,
  AcademyMissedQuestion,
  AcademyOption,
  AcademyPathState,
  AcademyQuestion,
  AcademyQuestionInput,
  AcademyQuestionStatus,
  AcademyResult,
  AcademyTranscript,
  AcademyLesson,
  AcademyModule,
  AcademyModuleTime,
  AcademyPath,
  AcademyProgressRow,
  AcademyWatch,
  AcademyWatchResult,
} from './database.types';
import { callFunction, supabase } from './supabase';

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

export type ModuleWithLessons = AcademyModule & { lessons: AcademyLesson[] };
export type PathTree = { path: AcademyPath; modules: ModuleWithLessons[] };

const bySort = <T extends { sort: number; created_at: string }>(a: T, b: T) => a.sort - b.sort || a.created_at.localeCompare(b.created_at);

/** A path with its modules and their lessons, in order. Staff see only live lessons (the database decides). */
async function loadTree(pathId: string): Promise<PathTree> {
  const path = unwrap(await supabase.from('academy_paths').select('*').eq('id', pathId).single());
  const modules = unwrap(await supabase.from('academy_modules').select('*').eq('path_id', pathId)).sort(bySort);
  const ids = modules.map((m) => m.id);
  const lessons = ids.length ? unwrap(await supabase.from('academy_lessons').select('*').in('module_id', ids)).sort(bySort) : [];
  return { path, modules: modules.map((m) => ({ ...m, lessons: lessons.filter((l) => l.module_id === m.id) })) };
}

// ───────── Reading ─────────
export function useAcademyPaths() {
  return useQuery({
    queryKey: ['academy', 'paths'],
    queryFn: async () => unwrap(await supabase.from('academy_paths').select('*')).sort(bySort),
  });
}

export function usePathTree(pathId: string | undefined) {
  return useQuery({ queryKey: ['academy', 'tree', pathId], enabled: !!pathId, queryFn: () => loadTree(pathId!) });
}

/** The paths given to me, each with its full tree. */
export function useMyTraining(userId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'mine', userId],
    enabled: !!userId,
    queryFn: async () => {
      const assignments = unwrap(await supabase.from('academy_assignments').select('*').eq('person_id', userId!)) as AcademyAssignment[];
      const trees = await Promise.all(assignments.map((a) => loadTree(a.path_id)));
      return assignments.map((a, i) => ({ assignment: a, ...trees[i] }));
    },
  });
}

export function useMyWatch(userId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'watch', userId],
    enabled: !!userId,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('academy_watch').select('*').eq('person_id', userId!)) as AcademyWatch[];
      return new Map(rows.map((r) => [r.lesson_id, r]));
    },
  });
}

export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'lesson', id],
    enabled: !!id,
    queryFn: async () => {
      const lesson = unwrap(await supabase.from('academy_lessons').select('*').eq('id', id!).single());
      const tree = await loadTree(
        unwrap(await supabase.from('academy_modules').select('path_id').eq('id', lesson.module_id).single()).path_id,
      );
      return { lesson, tree };
    },
  });
}

export function useModule(id: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'module', id],
    enabled: !!id,
    queryFn: async () => unwrap(await supabase.from('academy_modules').select('*').eq('id', id!).single()),
  });
}

export function useProgress(enabled = true) {
  return useQuery({
    queryKey: ['academy', 'progress'],
    enabled,
    queryFn: async () => unwrap(await supabase.rpc('academy_progress')) as AcademyProgressRow[],
  });
}

export function useModuleTime(enabled = true) {
  return useQuery({
    queryKey: ['academy', 'module-time'],
    enabled,
    queryFn: async () => unwrap(await supabase.rpc('academy_module_time')) as AcademyModuleTime[],
  });
}

/** Learning seconds per person over the last `days` days (owner sees everyone, others themselves). */
export function useActivity(days = 7, enabled = true) {
  return useQuery({
    queryKey: ['academy', 'activity', days],
    enabled,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('academy_activity').select('*').gte('day', addDaysIso(-(days - 1)))) as AcademyActivity[];
      const byPerson = new Map<string, number>();
      for (const r of rows) byPerson.set(r.person_id, (byPerson.get(r.person_id) ?? 0) + r.seconds);
      return { byPerson, total: rows.reduce((s, r) => s + r.seconds, 0) };
    },
  });
}

export function useAssignments(pathId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'assignments', pathId],
    enabled: !!pathId,
    queryFn: async () => unwrap(await supabase.from('academy_assignments').select('*').eq('path_id', pathId!).order('start_date')) as AcademyAssignment[],
  });
}

/** Short-lived link to play an uploaded video (4 hours). */
export function useVideoUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['academy', 'video-url', path],
    enabled: !!path,
    staleTime: 3 * 3600 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('academy-videos').createSignedUrl(path!, 4 * 3600);
      if (error) throw new Error(error.message);
      return data.signedUrl;
    },
  });
}

// ───────── Watching ─────────
export async function recordWatch(lessonId: string, from: number, to: number, position: number, duration: number | null) {
  return unwrap(
    await supabase.rpc('academy_record_watch', {
      p_lesson: lessonId,
      p_from: from,
      p_to: to,
      p_position: position,
      p_duration: duration && duration > 0 ? Math.round(duration) : null,
    }),
  ) as AcademyWatchResult;
}

// ───────── Studio (owner) ─────────
function useAcademyMutation<A, R = unknown>(fn: (a: A) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ['academy'] }) });
}

export function useSavePath() {
  return useAcademyMutation(async ({ id, ...fields }: { id?: string } & Partial<Pick<AcademyPath, 'title' | 'position' | 'description' | 'manager_id' | 'active' | 'sort'>>) =>
    id
      ? unwrap(await supabase.from('academy_paths').update(fields).eq('id', id).select().single())
      : unwrap(await supabase.from('academy_paths').insert({ title: fields.title ?? '', ...fields }).select().single()),
  );
}

export function useDeletePath() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_paths').delete().eq('id', id).select()));
}

export type ModuleFields = Partial<Omit<AcademyModule, 'id' | 'path_id' | 'created_at' | 'updated_at'>>;

export function useSaveModule() {
  return useAcademyMutation(async ({ id, path_id, ...fields }: { id?: string; path_id?: string } & ModuleFields) =>
    id
      ? unwrap(await supabase.from('academy_modules').update(fields).eq('id', id).select().single())
      : unwrap(await supabase.from('academy_modules').insert({ path_id: path_id!, title: fields.title ?? '', ...fields }).select().single()),
  );
}

export function useDeleteModule() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_modules').delete().eq('id', id).select()));
}

export type LessonFields = Partial<Pick<AcademyLesson, 'title' | 'summary' | 'sort' | 'source' | 'storage_path' | 'youtube_id' | 'duration_seconds' | 'status'>>;

export function useSaveLesson() {
  return useAcademyMutation(async ({ id, module_id, ...fields }: { id?: string; module_id?: string } & LessonFields) =>
    id
      ? unwrap(await supabase.from('academy_lessons').update(fields).eq('id', id).select().single())
      : unwrap(
          await supabase
            .from('academy_lessons')
            .insert({ module_id: module_id!, title: fields.title ?? '', source: fields.source ?? 'youtube', ...fields })
            .select()
            .single(),
        ),
  );
}

export function useDeleteLesson() {
  return useAcademyMutation(async (lesson: Pick<AcademyLesson, 'id' | 'storage_path'>) => {
    unwrap(await supabase.from('academy_lessons').delete().eq('id', lesson.id).select());
    // The file goes too; a failure here only leaves an orphan file behind.
    if (lesson.storage_path) await supabase.storage.from('academy-videos').remove([lesson.storage_path]);
  });
}

/** Swap the order of two modules or two lessons. */
export function useSwapOrder() {
  return useAcademyMutation(async ({ table, a, b }: { table: 'academy_modules' | 'academy_lessons'; a: { id: string; sort: number }; b: { id: string; sort: number } }) => {
    // Equal sort numbers (new items) would not swap, so spread them first.
    const sa = a.sort === b.sort ? b.sort + 1 : b.sort;
    unwrap(await supabase.from(table).update({ sort: sa }).eq('id', a.id).select());
    unwrap(await supabase.from(table).update({ sort: a.sort }).eq('id', b.id).select());
  });
}

export function useAssign() {
  return useAcademyMutation(async (a: { path_id: string; person_id: string; start_date: string }) =>
    unwrap(await supabase.from('academy_assignments').insert(a).select().single()),
  );
}

export function useUnassign() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_assignments').delete().eq('id', id).select()));
}

export function useUpdateAssignment() {
  return useAcademyMutation(async ({ id, start_date }: { id: string; start_date: string }) =>
    unwrap(await supabase.from('academy_assignments').update({ start_date }).eq('id', id).select().single()),
  );
}

export type PickedVideo = { uri: string; name: string; mimeType?: string | null; size?: number | null; file?: File };

/** How long a picked video runs, read in the browser before uploading (null elsewhere). */
export function readVideoDuration(v: PickedVideo): Promise<number | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const el = document.createElement('video');
    el.preload = 'metadata';
    const done = (d: number | null) => {
      el.removeAttribute('src');
      resolve(d);
    };
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? Math.round(el.duration) : null);
    el.onerror = () => done(null);
    el.src = v.uri;
  });
}

/** Upload a video into the private Academy bucket and return its storage path. */
export async function uploadAcademyVideo(moduleId: string, v: PickedVideo) {
  const ext = (v.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
  const contentType = v.mimeType || (ext === 'mov' ? 'video/quicktime' : ext === 'webm' ? 'video/webm' : 'video/mp4');
  const path = `${moduleId}/${Date.now()}.${ext}`;
  const body: Blob | ArrayBuffer = v.file ?? (await (await fetch(v.uri)).blob());
  const { error } = await supabase.storage.from('academy-videos').upload(path, body, { contentType, upsert: false });
  if (error) {
    if (/exceeded|too large|payload/i.test(error.message)) {
      throw new Error('This file is bigger than your storage plan allows. Make it smaller (720p is enough) or use a YouTube link.');
    }
    throw new Error(error.message);
  }
  return path;
}

/** Per path: modules, live / draft videos and people assigned (for the Studio list). */
export function useStudioCounts() {
  return useQuery({
    queryKey: ['academy', 'studio-counts'],
    queryFn: async () => {
      const [mods, lessons, assigned] = await Promise.all([
        supabase.from('academy_modules').select('id, path_id'),
        supabase.from('academy_lessons').select('module_id, status'),
        supabase.from('academy_assignments').select('path_id'),
      ]);
      const m = unwrap(mods);
      const l = unwrap(lessons);
      const a = unwrap(assigned);
      const pathOf = new Map(m.map((x) => [x.id, x.path_id]));
      const counts = new Map<string, { modules: number; live: number; drafts: number; people: number }>();
      const get = (id: string) => {
        if (!counts.has(id)) counts.set(id, { modules: 0, live: 0, drafts: 0, people: 0 });
        return counts.get(id)!;
      };
      for (const x of m) get(x.path_id).modules += 1;
      for (const x of l) {
        const p = pathOf.get(x.module_id);
        if (p) get(p)[x.status === 'live' ? 'live' : 'drafts'] += 1;
      }
      for (const x of a) get(x.path_id).people += 1;
      return counts;
    },
  });
}

/** How many videos a module has (to place a new one last). */
export function useLessonCount(moduleId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'lesson-count', moduleId],
    enabled: !!moduleId,
    queryFn: async () => {
      const { count, error } = await supabase.from('academy_lessons').select('id', { count: 'exact', head: true }).eq('module_id', moduleId!);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
}

export async function removeAcademyVideo(path: string) {
  await supabase.storage.from('academy-videos').remove([path]);
}

// ───────── Phase B: transcripts, questions, checks and tests ─────────

/** Where I stand on a path: checks passed, parts to rewatch, module tests. */
export function usePathState(pathId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'path-state', pathId],
    enabled: !!pathId,
    queryFn: async () => {
      const data = unwrap(await supabase.rpc('academy_path_state', { p_path: pathId! })) as AcademyPathState | null;
      return data ?? { lessons: {}, modules: {} };
    },
  });
}

export function useTranscript(lessonId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'transcript', lessonId],
    enabled: !!lessonId,
    queryFn: async () => {
      const { data, error } = await supabase.from('academy_transcripts').select('*').eq('lesson_id', lessonId!).maybeSingle();
      if (error) throw new Error(error.message);
      return (data as AcademyTranscript | null) ?? null;
    },
  });
}

export type BankQuestion = AcademyQuestion & { options: AcademyOption[] };

/** The question bank of one video, with marks (owner and the path manager only). */
export function useQuestionBank(lessonId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'bank', lessonId],
    enabled: !!lessonId,
    queryFn: async () => {
      const qs = unwrap(await supabase.from('academy_questions').select('*').eq('lesson_id', lessonId!)) as AcademyQuestion[];
      const ids = qs.map((q) => q.id);
      const opts = ids.length ? (unwrap(await supabase.from('academy_options').select('*').in('question_id', ids)) as AcademyOption[]) : [];
      return qs
        .map((q) => ({ ...q, options: opts.filter((o) => o.question_id === q.id).sort((a, b) => a.sort - b.sort) }))
        .sort((a, b) => (a.source_start ?? 0) - (b.source_start ?? 0) || a.created_at.localeCompare(b.created_at));
    },
  });
}

/** Approved / draft question counts for the videos of a path (Studio). */
export function useQuestionCounts(lessonIds: string[]) {
  return useQuery({
    queryKey: ['academy', 'question-counts', lessonIds.join(',')],
    enabled: lessonIds.length > 0,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('academy_questions').select('lesson_id, status').in('lesson_id', lessonIds)) as Pick<AcademyQuestion, 'lesson_id' | 'status'>[];
      const out = new Map<string, { approved: number; draft: number }>();
      for (const r of rows) {
        const c = out.get(r.lesson_id) ?? { approved: 0, draft: 0 };
        if (r.status === 'approved') c.approved += 1;
        else if (r.status === 'draft') c.draft += 1;
        out.set(r.lesson_id, c);
      }
      return out;
    },
  });
}

export function useSaveQuestion() {
  return useAcademyMutation(async (q: AcademyQuestionInput) => unwrap(await supabase.rpc('academy_save_question', { p: q })) as string);
}

export function useSetQuestionStatus() {
  return useAcademyMutation(async ({ ids, status }: { ids: string[]; status: AcademyQuestionStatus }) =>
    unwrap(await supabase.from('academy_questions').update({ status }).in('id', ids).select('id')),
  );
}

export function useDeleteQuestion() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_questions').delete().eq('id', id).select('id')));
}

export function useMissedQuestions(enabled = true) {
  return useQuery({
    queryKey: ['academy', 'missed'],
    enabled,
    queryFn: async () => unwrap(await supabase.rpc('academy_missed_questions', { p_limit: 8 })) as AcademyMissedQuestion[],
  });
}

/** Open a locked module test again after a talk (owner / path manager). */
export function useResetTest() {
  return useAcademyMutation(async (a: { person_id: string; module_id: string; note?: string }) =>
    unwrap(await supabase.rpc('academy_reset', { p_person: a.person_id, p_module: a.module_id, p_note: a.note ?? '' })),
  );
}

// Taking a check or test. Grading happens on the server; the phone never sees the marks.
export async function startCheck(lessonId: string) {
  return unwrap(await supabase.rpc('academy_start_check', { p_lesson: lessonId })) as AcademyAttemptPayload;
}

export async function startTest(moduleId: string) {
  return unwrap(await supabase.rpc('academy_start_test', { p_module: moduleId })) as AcademyAttemptPayload;
}

export async function saveAnswer(attemptId: string, questionId: string, optionId: string | null) {
  const { error } = await supabase.rpc('academy_answer', { p_attempt: attemptId, p_question: questionId, p_option: optionId });
  if (error) throw new Error(error.message);
}

export async function submitAttempt(attemptId: string, answers: Record<string, string | null>) {
  return unwrap(await supabase.rpc('academy_submit', { p_attempt: attemptId, p_answers: answers })) as AcademyResult;
}

export function useAttemptResult(attemptId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'result', attemptId],
    enabled: !!attemptId,
    queryFn: async () => unwrap(await supabase.rpc('academy_attempt_result', { p_attempt: attemptId! })) as AcademyResult,
  });
}

// Studio: transcripts and AI drafting go through the academy function.
export async function saveCaptions(lessonId: string, text: string) {
  return callFunction<{ pieces: number; timed: boolean; warning: string | null }>('academy', { action: 'save_captions', lesson_id: lessonId, text });
}

export async function rewriteChapters(lessonId: string) {
  return callFunction<{ ok: true }>('academy', { action: 'chapters', lesson_id: lessonId });
}

export async function draftQuestions(lessonId: string, count: number, language: 'en' | 'hi' | 'mr') {
  return callFunction<{ saved: number; skipped: number; cost_usd: number }>('academy', { action: 'draft_questions', lesson_id: lessonId, count, language });
}

export async function transcribePiece(a: { lessonId: string; offset: number; pieceSeconds: number; duration: number; audio: string; language: string }) {
  return callFunction<{ upto: number; done: boolean; pieces: number; warning: string | null }>('academy', {
    action: 'transcribe_piece',
    lesson_id: a.lessonId,
    offset: a.offset,
    piece_seconds: a.pieceSeconds,
    duration: a.duration,
    audio: a.audio,
    language: a.language,
  });
}

// ───────── Phase C: points, levels, certificates, Transparency Centre ─────────

/** A person's points history, newest first (own, or anyone's for the owner / their manager). */
export function usePoints(personId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'points', personId],
    enabled: !!personId,
    queryFn: async () =>
      unwrap(await supabase.from('academy_points').select('*').eq('person_id', personId!).order('created_at', { ascending: false })) as AcademyPoint[],
  });
}

export function useCertificates(personId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'certificates', personId],
    enabled: !!personId,
    queryFn: async () =>
      unwrap(await supabase.from('academy_certificates').select('*').eq('person_id', personId!).order('issued_at', { ascending: false })) as AcademyCertificate[],
  });
}

export function useCertificate(id: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'certificate', id],
    enabled: !!id,
    queryFn: async () => unwrap(await supabase.from('academy_certificates').select('*').eq('id', id!).single()) as AcademyCertificate,
  });
}

export function useLevels() {
  return useQuery({
    queryKey: ['academy', 'levels'],
    queryFn: async () => (unwrap(await supabase.from('academy_levels').select('*')) as AcademyLevel[]).sort((a, b) => a.sort - b.sort || a.min_points - b.min_points),
  });
}

export type LevelFields = Pick<AcademyLevel, 'title' | 'min_points' | 'needs_path' | 'min_avg' | 'sort'>;

export function useSaveLevel() {
  return useAcademyMutation(async ({ id, ...fields }: { id?: string } & LevelFields) =>
    id
      ? unwrap(await supabase.from('academy_levels').update(fields).eq('id', id).select().single())
      : unwrap(await supabase.from('academy_levels').insert(fields).select().single()),
  );
}

export function useDeleteLevel() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_levels').delete().eq('id', id).select('id')));
}

/** Everyone's training and work numbers for a period (India dates, both days included). */
export function useTransparency(from: string, to: string) {
  return useQuery({
    queryKey: ['academy', 'transparency', from, to],
    queryFn: async () => unwrap(await supabase.rpc('academy_transparency', { p_from: from, p_to: to })) as AcademyTransparencyRow[],
  });
}

export function useAdjustPoints() {
  return useAcademyMutation(async (a: { person_id: string; points: number; reason: string }) =>
    unwrap(await supabase.rpc('academy_adjust_points', { p_person: a.person_id, p_points: a.points, p_reason: a.reason })),
  );
}

export function useRecordReview() {
  return useAcademyMutation(async (a: { person_id: string; level_id: string; note: string; me: string }) =>
    unwrap(await supabase.from('academy_level_reviews').insert({ person_id: a.person_id, level_id: a.level_id, note: a.note, created_by: a.me }).select('id')),
  );
}

export function useRevokeCertificate() {
  return useAcademyMutation(async (a: { id: string; reason: string }) =>
    unwrap(await supabase.rpc('academy_revoke_certificate', { p_id: a.id, p_reason: a.reason })),
  );
}

// ───────── Ask the Academy ─────────
/** My own questions, newest first. */
export function useMyDoubts(userId: string | undefined) {
  return useQuery({
    queryKey: ['academy', 'doubts', 'mine', userId],
    enabled: !!userId,
    queryFn: async () =>
      unwrap(await supabase.from('academy_doubts').select('*').eq('person_id', userId!).order('created_at', { ascending: false }).limit(50)) as AcademyDoubt[],
  });
}

/**
 * Questions from other people that I can see as owner or path manager: waiting ones first,
 * then the latest answered ones (so the answers Claude gave can be checked).
 */
export function useTeamDoubts(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['academy', 'doubts', 'team', userId],
    enabled: enabled && !!userId,
    queryFn: async () => {
      const [waiting, recent] = await Promise.all([
        supabase.from('academy_doubts').select('*').eq('status', 'waiting').neq('person_id', userId!).order('created_at'),
        supabase.from('academy_doubts').select('*').neq('status', 'waiting').neq('person_id', userId!).order('created_at', { ascending: false }).limit(40),
      ]);
      return { waiting: unwrap(waiting) as AcademyDoubt[], recent: unwrap(recent) as AcademyDoubt[] };
    },
  });
}

export function useFaq(pathId: string | null | undefined) {
  return useQuery({
    queryKey: ['academy', 'faq', pathId ?? 'all'],
    queryFn: async () => {
      let q = supabase.from('academy_faq').select('*');
      if (pathId) q = q.eq('path_id', pathId);
      return unwrap(await q.order('uses', { ascending: false }).order('created_at', { ascending: false })) as AcademyFaq[];
    },
  });
}

export function useAsk() {
  return useAcademyMutation((a: { pathId: string; question: string; lessonId?: string | null }) =>
    callFunction<AcademyAskReply>('academy', { action: 'ask', path_id: a.pathId, question: a.question, lesson_id: a.lessonId ?? null }),
  );
}

export function useEscalateDoubt() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.rpc('academy_escalate_doubt', { p_doubt: id })));
}

export function useDoubtSeen() {
  return useAcademyMutation(async (a: { id: string; helped?: boolean | null }) =>
    unwrap(await supabase.rpc('academy_doubt_seen', { p_doubt: a.id, p_helped: a.helped ?? null })),
  );
}

export function useReplyDoubt() {
  return useAcademyMutation(async (a: { id: string; answer: string; toFaq: boolean }) =>
    unwrap(await supabase.rpc('academy_reply_doubt', { p_doubt: a.id, p_answer: a.answer, p_to_faq: a.toFaq })),
  );
}

export function useSaveFaq() {
  return useAcademyMutation(async ({ id, ...f }: { id?: string; path_id: string; question: string; answer: string; me: string }) =>
    id
      ? unwrap(await supabase.from('academy_faq').update({ question: f.question, answer: f.answer }).eq('id', id).select('id'))
      : unwrap(await supabase.from('academy_faq').insert({ path_id: f.path_id, question: f.question, answer: f.answer, created_by: f.me }).select('id')),
  );
}

export function useDeleteFaq() {
  return useAcademyMutation(async (id: string) => unwrap(await supabase.from('academy_faq').delete().eq('id', id).select('id')));
}

export function useMostAsked(enabled = true) {
  return useQuery({
    queryKey: ['academy', 'most-asked'],
    enabled,
    queryFn: async () => unwrap(await supabase.rpc('academy_most_asked', {})) as AcademyMostAsked[],
  });
}

export function usePersonTime(enabled = true) {
  return useQuery({
    queryKey: ['academy', 'person-time'],
    enabled,
    queryFn: async () => unwrap(await supabase.rpc('academy_person_time')) as AcademyPersonTime[],
  });
}
