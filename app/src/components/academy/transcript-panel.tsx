/**
 * Studio: the transcript of one video, and the way to get it.
 * - Uploaded video: "Transcribe with Sarvam AI" cuts the sound into 25-second pieces in this
 *   browser and sends them one by one. It can stop and continue where it left off.
 * - YouTube video (or any video): paste the captions from YouTube Studio.
 * Then Claude writes chapters, and questions can be drafted from the transcript.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { Body, Button, Card, Chip, ErrorText, Field, Label, Meter, Notice, Segmented, TextLink } from '@/components/ui';
import { clock } from '@/lib/academy';
import { canTranscribeHere, loadSpeech, PIECE_SECONDS, resumeFrom, toBase64, wavBytes } from '@/lib/academy-audio';
import { rewriteChapters, saveCaptions, transcribePiece, useTranscript, useVideoUrl } from '@/lib/academy-queries';
import type { AcademyLesson } from '@/lib/database.types';

type Lang = 'unknown' | 'en-IN' | 'hi-IN' | 'mr-IN';
const LANG_NAME: Record<string, string> = { 'en-IN': 'English', 'hi-IN': 'Hindi', 'mr-IN': 'Marathi' };

export function TranscriptPanel({ lesson }: { lesson: AcademyLesson }) {
  const qc = useQueryClient();
  const t = useTranscript(lesson.id);
  const video = useVideoUrl(lesson.source === 'upload' ? lesson.storage_path : null);
  const [lang, setLang] = useState<Lang>('unknown');
  const [paste, setPaste] = useState(false);
  const [captions, setCaptions] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ upto: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const stop = useRef(false);

  const tr = t.data;
  const refresh = () => qc.invalidateQueries({ queryKey: ['academy', 'transcript', lesson.id] });
  const canSarvam = lesson.source === 'upload' && !!lesson.storage_path && Platform.OS === 'web' && canTranscribeHere();
  const resumeAt = resumeFrom(tr?.job_id, tr?.status);

  const transcribe = async (from: number) => {
    if (!video.data) return setError('The video link is not ready yet. Try again in a moment.');
    setError(null);
    setNote(null);
    stop.current = false;
    try {
      const samples = await loadSpeech(video.data, (s) => setBusy(s === 'download' ? 'Downloading the video…' : 'Reading the sound…'));
      const total = Math.ceil(samples.length / 16000);
      let offset = from >= total ? 0 : from;
      setBusy('Transcribing with Sarvam AI… keep this page open.');
      while (offset < total) {
        if (stop.current) {
          setNote(`Stopped at ${clock(offset)}. Press Continue to carry on from there.`);
          break;
        }
        setProgress({ upto: offset, total });
        const piece = Math.min(PIECE_SECONDS, total - offset);
        const res = await transcribePiece({
          lessonId: lesson.id,
          offset,
          pieceSeconds: piece,
          duration: total,
          audio: toBase64(wavBytes(samples, offset, piece)),
          language: lang,
        });
        offset = res.upto;
        if (res.done) {
          setNote(res.warning ?? 'Transcript ready. Chapters are written; you can draft questions now.');
          break;
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
      setProgress(null);
      refresh();
    }
  };

  const savePasted = async () => {
    setError(null);
    setNote(null);
    if (captions.trim().length < 20) return setError('Paste the captions or the transcript text first.');
    setBusy('Saving the captions and writing chapters…');
    try {
      const res = await saveCaptions(lesson.id, captions);
      setCaptions('');
      setPaste(false);
      setNote(
        res.warning ??
          (res.timed
            ? `Saved ${res.pieces} timed lines. Chapters are written.`
            : 'Saved, but the text has no times, so “rewatch 6:10–7:05” will point at the whole video. Captions with times work better.'),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
      refresh();
    }
  };

  const chapters = async () => {
    setError(null);
    setBusy('Writing chapters…');
    try {
      await rewriteChapters(lesson.id);
      setNote('Chapters written again.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
      refresh();
    }
  };

  const has = !!tr && tr.segments.length > 0;
  const status = !tr
    ? 'No transcript yet'
    : tr.status === 'done'
      ? `${tr.source === 'sarvam' ? 'Transcribed by Sarvam AI' : 'From pasted captions'} · ${tr.segments.length} lines${tr.language && LANG_NAME[tr.language] ? ` · ${LANG_NAME[tr.language]}` : ''}`
      : tr.status === 'failed'
        ? `Stopped at ${clock(resumeAt)}`
        : tr.status === 'running'
          ? `Part done: up to ${clock(resumeAt)}`
          : 'Waiting';

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Label>Transcript</Label>
          <Body weight="semibold">{status}</Body>
        </View>
        {tr?.status === 'done' ? <Chip>Ready</Chip> : tr?.status === 'failed' ? <Chip tone="attention">Stopped</Chip> : null}
      </View>
      <Body muted size={13}>
        Questions are drafted from what the video says, and every question remembers the minute it comes from.
      </Body>

      {tr?.status === 'failed' && tr.error ? <ErrorText>{tr.error}</ErrorText> : null}

      {progress ? (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row' }}>
            <Meter value={progress.upto / Math.max(1, progress.total)} />
          </View>
          <Body muted size={13}>
            {clock(progress.upto)} of {clock(progress.total)}
          </Body>
        </View>
      ) : null}
      {busy ? <Notice>{busy}</Notice> : null}
      {note ? <Notice>{note}</Notice> : null}
      <ErrorText>{error}</ErrorText>

      {tr?.chapters?.length ? (
        <View style={{ gap: 4 }}>
          <Label>Chapters</Label>
          {tr.chapters.map((c) => (
            <View key={c.s} style={{ flexDirection: 'row', gap: 10 }}>
              <Body muted size={13} style={{ width: 48 }}>{clock(c.s)}</Body>
              <Body size={14} style={{ flex: 1 }}>{c.title}</Body>
            </View>
          ))}
        </View>
      ) : null}

      {canSarvam && !busy ? (
        <>
          <Segmented
            label="Language spoken"
            options={[
              { value: 'unknown', label: 'Auto' },
              { value: 'mr-IN', label: 'मराठी' },
              { value: 'hi-IN', label: 'हिंदी' },
              { value: 'en-IN', label: 'English' },
            ]}
            value={lang}
            onChange={setLang}
          />
          {resumeAt > 0 ? (
            <Button label={`Continue from ${clock(resumeAt)}`} onPress={() => transcribe(resumeAt)} />
          ) : null}
          <Button
            label={has ? 'Transcribe again with Sarvam AI' : 'Transcribe with Sarvam AI'}
            variant={has || resumeAt > 0 ? 'secondary' : 'primary'}
            onPress={() => transcribe(0)}
          />
          <Body muted size={13}>About ₹10–15 for a 10-minute video. Mixed Marathi, Hindi and English is fine.</Body>
        </>
      ) : null}
      {busy && progress ? <Button label="Stop" variant="secondary" size="small" onPress={() => {
            stop.current = true;
          }} /> : null}
      {lesson.source === 'upload' && Platform.OS !== 'web' ? (
        <Notice>To transcribe an uploaded video, open Control Centre on a computer in Chrome.</Notice>
      ) : null}

      {!busy ? (
        paste ? (
          <View style={{ gap: 10 }}>
            <Field
              label="Captions or transcript"
              value={captions}
              onChangeText={setCaptions}
              multiline
              placeholder={'0:00\nWelcome to A P Technologies…'}
              hint="YouTube Studio › Subtitles › ⋮ › Download (.srt or .vtt), or open the video’s transcript and copy it with the times."
            />
            <Button label="Save transcript" onPress={savePasted} />
            <TextLink label="Cancel" onPress={() => setPaste(false)} />
          </View>
        ) : (
          <Button
            label={lesson.source === 'youtube' ? (has ? 'Paste new captions' : 'Paste captions from YouTube') : 'Paste a transcript instead'}
            variant={lesson.source === 'youtube' && !has ? 'primary' : 'secondary'}
            size={lesson.source === 'youtube' && !has ? 'large' : 'small'}
            onPress={() => setPaste(true)}
          />
        )
      ) : null}

      {has && !busy ? (
        <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
          <TextLink label={show ? 'Hide transcript' : 'Read transcript'} onPress={() => setShow(!show)} />
          <TextLink label="Write chapters again" onPress={chapters} />
        </View>
      ) : null}
      {show && tr ? (
        <View style={{ gap: 6 }}>
          {tr.segments.slice(0, 400).map((s, i) => (
            <View key={`${s.s}-${i}`} style={{ flexDirection: 'row', gap: 10 }}>
              <Body muted size={12} style={{ width: 44 }}>{clock(s.s)}</Body>
              <Body size={13} style={{ flex: 1 }}>{s.t}</Body>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
