import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { addDaysIso } from './calc';
import type {
  AcademyActivity,
  AcademyAssignment,
  AcademyLesson,
  AcademyModule,
  AcademyModuleTime,
  AcademyPath,
  AcademyProgressRow,
  AcademyWatch,
  AcademyWatchResult,
} from './database.types';
import { supabase } from './supabase';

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
function useAcademyMutation<A>(fn: (a: A) => Promise<unknown>) {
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
