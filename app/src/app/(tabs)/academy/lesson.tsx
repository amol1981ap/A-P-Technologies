import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type RefObject } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { AcademyPlayer } from '@/components/academy/player';
import type { PlayerHandle } from '@/components/academy/player-types';
import { Body, Button, Card, Chip, ErrorText, Header, Label, LinkRow, Loading, Meter, Notice, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clock, span, watchedPct, WatchTracker } from '@/lib/academy';
import { recordWatch, useLesson, useMyWatch, usePathState, useTranscript, useVideoUrl } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyLesson, AcademyLessonState, AcademyModule, AcademyWatchResult } from '@/lib/database.types';

export default function LessonScreen() {
  const { id, at } = useLocalSearchParams<{ id: string; at?: string }>();
  const { session } = useAuth();
  const me = session?.user.id;
  const q = useLesson(id);
  const watch = useMyWatch(me);
  const lesson = q.data?.lesson;
  const video = useVideoUrl(lesson?.source === 'upload' ? lesson.storage_path : null);

  const w = lesson ? watch.data?.get(lesson.id) : undefined;
  const [live, setLive] = useState<AcademyWatchResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const player = useRef<PlayerHandle | null>(null);
  const qc = useQueryClient();
  const transcript = useTranscript(lesson?.id);

  const place = useMemo(() => {
    if (!q.data) return null;
    const { tree, lesson: l } = q.data;
    const mi = tree.modules.findIndex((m) => m.id === l.module_id);
    const mod = tree.modules[mi];
    const visible = mod?.lessons.filter((x) => x.status === 'live' || x.id === l.id) ?? [];
    const li = visible.findIndex((x) => x.id === l.id);
    return { path: tree.path, module: mod, moduleNo: mi + 1, lessons: visible, next: visible[li + 1] ?? null };
  }, [q.data]);
  const state = usePathState(place?.path.id);

  if (q.isLoading || watch.isLoading) return <Screen nested><Loading /></Screen>;
  if (q.error || !lesson || !place) {
    return (
      <Screen nested>
        <ErrorText>{q.error ? (q.error as Error).message : 'This lesson could not be found.'}</ErrorText>
      </Screen>
    );
  }

  const duration = live?.duration_seconds ?? lesson.duration_seconds;
  const unique = live?.unique_seconds ?? w?.unique_seconds ?? 0;
  const completed = live?.completed ?? !!w?.completed_at;
  const pct = watchedPct(unique, duration);
  const need = place.module?.watch_required_pct ?? 90;
  const askedAt = at != null && /^\d+$/.test(at) ? Number(at) : null;
  const startAt = askedAt ?? (!w || w.completed_at || (duration && w.last_position > duration - 10) ? 0 : w.last_position);
  const ls = state.data?.lessons[lesson.id];
  const chapters = transcript.data?.chapters ?? [];
  const seek = (s: number) => player.current?.seek(s);

  return (
    <Screen nested>
      <Stack.Screen options={{ title: place.module?.title ?? 'Lesson' }} />
      <Header eyebrow={`${place.path.title} · Module ${place.moduleNo}`} title={lesson.title} />
      {lesson.status === 'draft' ? <Chip tone="neutral">Draft · only you and the manager can see this</Chip> : null}

      {lesson.source === 'upload' && video.isLoading ? <Loading /> : null}
      {video.error ? <ErrorText>{(video.error as Error).message}</ErrorText> : null}
      {lesson.source === 'youtube' || video.data ? (
        <TrackedPlayer
          key={lesson.id}
          lesson={lesson}
          url={video.data ?? null}
          startAt={startAt}
          handleRef={player}
          onResult={(r) => {
            setLive(r);
            setSaveError(null);
            // Rewatching a missed part: refresh the "parts left" list as it fills.
            if (ls?.rewatch.length) qc.invalidateQueries({ queryKey: ['academy', 'path-state'] });
          }}
          onError={setSaveError}
        />
      ) : null}

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Body weight="semibold" style={{ flex: 1 }}>
            {completed ? 'Watched' : `Watched ${pct}%`}
          </Body>
          {completed ? <Chip>Done</Chip> : <Body muted size={13}>done at {need}%</Body>}
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Meter value={pct / 100} marker={completed ? undefined : need / 100} />
        </View>
        <Body muted size={13}>
          Only the parts you really watch count. Skipping ahead or replaying a part does not add time.
          {duration ? ` Video length ${clock(duration)}.` : ''}
        </Body>
      </Card>
      {saveError ? <ErrorText>Your watching could not be saved: {saveError}</ErrorText> : null}
      {completed && !w?.completed_at ? <Notice>Lesson done. It now counts in your progress.</Notice> : null}

      {ls && place.module ? (
        <CheckCard lessonId={lesson.id} state={ls} module={place.module} watched={completed} need={need} onSeek={seek} />
      ) : null}

      {chapters.length ? (
        <>
          <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Chapters</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {chapters.map((ch, i) => (
              <LinkRow key={`${ch.s}-${i}`} first={i === 0} title={ch.title} detail={clock(ch.s)} onPress={() => seek(ch.s)} />
            ))}
          </Card>
        </>
      ) : null}

      {lesson.summary ? (
        <Card style={{ gap: 6 }}>
          <Label>About this video</Label>
          <Body>{lesson.summary}</Body>
        </Card>
      ) : null}

      <Card style={{ paddingVertical: Spacing.one }}>
        <LinkRow
          first
          title="Ask a doubt about this video"
          detail="Answered from the training videos, with the place to watch"
          onPress={() => router.push({ pathname: '/academy/ask', params: { path: place.path.id, lesson: lesson.id } })}
        />
      </Card>

      {place.next ? (
        <Button
          label={`Next: ${place.next.title}`}
          variant={completed ? 'primary' : 'secondary'}
          onPress={() => router.replace({ pathname: '/academy/lesson', params: { id: place.next!.id } })}
        />
      ) : null}

      {place.lessons.length > 1 ? (
        <>
          <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>In this module</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {place.lessons.map((l, i) => {
              const lw = watch.data?.get(l.id);
              const here = l.id === lesson.id;
              return (
                <LinkRow
                  key={l.id}
                  first={i === 0}
                  title={`${i + 1}. ${l.title}`}
                  detail={here ? 'Playing now' : l.duration_seconds ? clock(l.duration_seconds) : undefined}
                  right={lw?.completed_at || (here && completed) ? <Chip>Watched</Chip> : null}
                  onPress={here ? undefined : () => router.replace({ pathname: '/academy/lesson', params: { id: l.id } })}
                />
              );
            })}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

/** The player plus the tracker that reports real watching to the server. */
function TrackedPlayer({
  lesson,
  url,
  startAt,
  handleRef,
  onResult,
  onError,
}: {
  lesson: AcademyLesson;
  url: string | null;
  startAt: number;
  handleRef: RefObject<PlayerHandle | null>;
  onResult: (r: AcademyWatchResult) => void;
  onError: (m: string) => void;
}) {
  const qc = useQueryClient();
  // Fixed for the life of this player: refetched progress or a fresh signed link must not restart the video.
  const [src] = useState(url);
  const [start] = useState(startAt);
  const result = useEffectEvent((r: AcademyWatchResult) => onResult(r));
  const failed = useEffectEvent((m: string) => onError(m));

  useEffect(() => {
    let wasDone = false;
    const tracker = new WatchTracker((r) => {
      recordWatch(lesson.id, r.from, r.to, r.position, handleRef.current?.duration() ?? null)
        .then((res) => {
          result(res);
          if (res.completed && !wasDone) {
            wasDone = true;
            qc.invalidateQueries({ queryKey: ['academy'] });
          }
        })
        .catch((e: Error) => failed(e.message));
    });
    const timer = setInterval(() => {
      const h = handleRef.current;
      if (h) tracker.sample(h.time(), h.playing());
    }, 1000);
    const flush = () => {
      const h = handleRef.current;
      if (h) tracker.flush(h.time());
    };
    const onHide = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') flush();
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onHide);
      flush();
      qc.invalidateQueries({ queryKey: ['academy', 'watch'] });
    };
  }, [lesson.id, qc, handleRef]);

  return (
    <AcademyPlayer
      url={src}
      youtubeId={lesson.source === 'youtube' ? lesson.youtube_id : null}
      startAt={start}
      onReady={(h) => {
        handleRef.current = h;
      }}
    />
  );
}

/**
 * The 5-question check under the video: opens once the video is watched, shows the last
 * score, and after a miss lists the parts to rewatch (each plays from its start).
 */
function CheckCard({
  lessonId,
  state,
  module,
  watched,
  need,
  onSeek,
}: {
  lessonId: string;
  state: AcademyLessonState;
  module: AcademyModule;
  watched: boolean;
  need: number;
  onSeek: (s: number) => void;
}) {
  if (state.questions === 0) return null;
  const n = Math.min(state.questions, module.check_questions);
  const open = state.rewatch.filter((r) => r.watched < 0.9 * Math.max(1, r.to - r.from));
  const last = state.check_last;
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Body weight="semibold" style={{ flex: 1 }}>Video check</Body>
        {state.check_passed ? <Chip>Passed</Chip> : last ? <Chip tone="attention">{`Last try ${last.score}/${last.max}`}</Chip> : null}
      </View>
      {state.check_passed ? (
        <>
          <Body muted size={13}>{last ? `You scored ${last.score} of ${last.max}.` : 'Done.'}</Body>
          {last ? (
            <Button label="See result" variant="secondary" size="small" onPress={() => router.push({ pathname: '/academy/result', params: { attempt: last.attempt_id } })} />
          ) : null}
        </>
      ) : open.length ? (
        <>
          <Body>Rewatch these parts, then the check opens again with fresh questions.</Body>
          {open.map((r, i) => (
            <Pressable key={`${r.from}-${i}`} onPress={() => onSeek(r.from)} style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Body weight="medium" style={{ flex: 1 }}>{span(r.from, r.to)}</Body>
                <Chip tone="neutral">{`Play from ${clock(r.from)}`}</Chip>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <Meter value={Math.min(1, r.watched / Math.max(1, r.to - r.from))} marker={0.9} />
              </View>
            </Pressable>
          ))}
        </>
      ) : watched ? (
        <>
          <Body muted size={13}>{`${n} questions from this video. Pass at ${Math.ceil((module.check_pass * n) / Math.max(1, module.check_questions))} right. No time limit.`}</Body>
          <Button label={`Take the ${n}-question check`} onPress={() => router.push({ pathname: '/academy/test', params: { lesson: lessonId } })} />
        </>
      ) : (
        <Body muted size={13}>{`Opens when you have watched ${need}% of the video.`}</Body>
      )}
    </Card>
  );
}
