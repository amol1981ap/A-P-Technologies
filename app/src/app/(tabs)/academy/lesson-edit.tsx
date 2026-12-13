import * as DocumentPicker from 'expo-document-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { TranscriptPanel } from '@/components/academy/transcript-panel';
import { Body, Button, Card, Chip, ErrorText, Field, Header, Label, LinkRow, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clock, parseClock, youtubeId } from '@/lib/academy';
import {
  readVideoDuration,
  removeAcademyVideo,
  uploadAcademyVideo,
  useDeleteLesson,
  useLesson,
  useLessonCount,
  useQuestionCounts,
  useSaveLesson,
  type PickedVideo,
} from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyLesson, AcademyLessonSource, AcademyLessonStatus } from '@/lib/database.types';

export default function LessonEditScreen() {
  const { id, module } = useLocalSearchParams<{ id?: string; module?: string }>();
  const { isOwner } = useAuth();
  const existing = useLesson(id);
  const count = useLessonCount(id ? undefined : module);

  if (!isOwner) return <Screen nested><ErrorText>Only the owner can add or change videos.</ErrorText></Screen>;
  if (id && existing.isLoading) return <Screen nested><Loading /></Screen>;
  if (id && (existing.error || !existing.data)) {
    return <Screen nested><ErrorText>{existing.error ? (existing.error as Error).message : 'Video not found.'}</ErrorText></Screen>;
  }
  if (!id && !module) return <Screen nested><ErrorText>Open this from a module in Studio.</ErrorText></Screen>;

  const lesson = existing.data?.lesson ?? null;
  return (
    <Editor
      key={lesson?.updated_at ?? 'new'}
      lesson={lesson}
      moduleId={lesson?.module_id ?? module!}
      nextSort={(count.data ?? 0) + 1}
    />
  );
}

function Editor({ lesson, moduleId, nextSort }: { lesson: AcademyLesson | null; moduleId: string; nextSort: number }) {
  const save = useSaveLesson();
  const del = useDeleteLesson();
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [summary, setSummary] = useState(lesson?.summary ?? '');
  const [source, setSource] = useState<AcademyLessonSource>(lesson?.source ?? 'youtube');
  const [link, setLink] = useState(lesson?.youtube_id ? `https://youtu.be/${lesson.youtube_id}` : '');
  const [picked, setPicked] = useState<PickedVideo | null>(null);
  const [length, setLength] = useState(lesson?.duration_seconds ? clock(lesson.duration_seconds) : '');
  const [status, setStatus] = useState<AcademyLessonStatus>(lesson?.status ?? 'draft');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const counts = useQuestionCounts(lesson ? [lesson.id] : []);
  const qc = lesson ? counts.data?.get(lesson.id) : undefined;

  const pick = async () => {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({ type: 'video/*', copyToCacheDirectory: true, multiple: false });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0] as DocumentPicker.DocumentPickerAsset & { file?: File };
    const v: PickedVideo = { uri: a.uri, name: a.name, mimeType: a.mimeType, size: a.size, file: a.file };
    setPicked(v);
    if (!title.trim()) setTitle(a.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    const d = await readVideoDuration(v);
    if (d) setLength(clock(d));
  };

  const submit = async () => {
    setError(null);
    if (title.trim().length < 2) return setError('Give the video a title.');
    const seconds = length.trim() ? parseClock(length) : null;
    if (length.trim() && (seconds == null || seconds < 1)) return setError('Length as minutes:seconds, e.g. 12:30. Or leave it empty: the player fills it in.');
    let yt: string | null = null;
    if (source === 'youtube') {
      yt = youtubeId(link);
      if (!yt) return setError('Paste the YouTube link of the video (set it to Unlisted on YouTube).');
    } else if (!picked && !lesson?.storage_path) {
      return setError('Choose the video file to upload.');
    }
    try {
      let storagePath = source === 'upload' ? (lesson?.storage_path ?? null) : null;
      if (source === 'upload' && picked) {
        setBusy('Uploading the video… keep this page open.');
        storagePath = await uploadAcademyVideo(moduleId, picked);
      }
      setBusy('Saving…');
      const fields = {
        title: title.trim(),
        summary: summary.trim(),
        source,
        youtube_id: source === 'youtube' ? yt : null,
        storage_path: storagePath,
        duration_seconds: seconds,
        status,
      };
      const saved = (lesson
        ? await save.mutateAsync({ id: lesson.id, ...fields })
        : await save.mutateAsync({ module_id: moduleId, sort: nextSort, ...fields })) as AcademyLesson;
      // An older uploaded file that is no longer used.
      if (lesson?.storage_path && lesson.storage_path !== saved.storage_path) await removeAcademyVideo(lesson.storage_path);
      setBusy(null);
      router.back();
    } catch (e) {
      setBusy(null);
      setError((e as Error).message);
    }
  };

  const remove = async () => {
    if (!lesson) return;
    if (!sure) return setSure(true);
    try {
      await del.mutateAsync(lesson);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen nested>
      <Stack.Screen options={{ title: lesson ? 'Edit video' : 'Add video' }} />
      <Header eyebrow="Studio · video" title={lesson ? lesson.title : 'Add a video'} />

      <Card style={{ gap: 12 }}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="Handling “steel is cheaper”" />
        <Field label="What the video teaches" value={summary} onChangeText={setSummary} multiline hint="Shown under the video." />
        <Segmented
          label="Where the video is"
          options={[
            { value: 'youtube', label: 'YouTube link' },
            { value: 'upload', label: 'Upload a file' },
          ]}
          value={source}
          onChange={setSource}
        />
        {source === 'youtube' ? (
          <>
            <Field label="YouTube link" value={link} onChangeText={setLink} placeholder="https://youtu.be/…" autoCapitalize="none" />
            <Body muted size={13}>
              Set the video to Unlisted on YouTube. Anyone with the link can still watch it, so keep private material as an uploaded file.
            </Body>
          </>
        ) : (
          <>
            <Button label={picked || lesson?.storage_path ? 'Choose a different file' : 'Choose video file'} variant="secondary" onPress={pick} />
            {picked ? (
              <Body size={13}>
                {picked.name}
                {picked.size ? ` · ${(picked.size / 1048576).toFixed(0)} MB` : ''}
              </Body>
            ) : lesson?.storage_path ? (
              <Body muted size={13}>A file is uploaded. Choose another only to replace it.</Body>
            ) : null}
            <Body muted size={13}>Stored privately: only your team, signed in, can play it. 720p MP4 keeps files small and plays well on phones.</Body>
          </>
        )}
        <Field label="Length (minutes:seconds)" value={length} onChangeText={setLength} placeholder="12:30" hint="Optional. The player fills it in the first time someone watches." />
        <Segmented
          label="Who can see it"
          options={[
            { value: 'draft', label: 'Draft: only you' },
            { value: 'live', label: 'Live: the team' },
          ]}
          value={status}
          onChange={setStatus}
        />
      </Card>

      {busy ? <Notice>{busy}</Notice> : null}
      <ErrorText>{error}</ErrorText>
      <Button label={lesson ? 'Save video' : 'Add video'} onPress={submit} busy={!!busy} />
      {lesson ? (
        <>
          <Label style={{ marginTop: Spacing.three, marginLeft: Spacing.one }}>Transcript and questions</Label>
          <TranscriptPanel lesson={lesson} />
          <Card style={{ paddingVertical: Spacing.one }}>
            <LinkRow
              first
              title="Questions for this video"
              detail={
                qc
                  ? `${qc.approved} approved${qc.draft ? ` · ${qc.draft} waiting for your review` : ''}`
                  : 'Draft them with AI from the transcript, or write your own'
              }
              right={qc?.draft ? <Chip tone="attention">{`${qc.draft} to review`}</Chip> : null}
              onPress={() => router.push({ pathname: '/academy/questions', params: { lesson: lesson.id } })}
            />
          </Card>
          <Button label="Watch it" variant="secondary" onPress={() => router.push({ pathname: '/academy/lesson', params: { id: lesson.id } })} />
          <Button
            label={sure ? 'Tap again: delete the video and everyone’s progress on it' : 'Delete video'}
            variant={sure ? 'urgent' : 'secondary'}
            size="small"
            onPress={remove}
            busy={del.isPending}
          />
        </>
      ) : null}
    </Screen>
  );
}
