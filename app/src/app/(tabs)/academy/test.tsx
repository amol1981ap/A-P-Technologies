/**
 * Taking a video check (?lesson=ID) or a module test (?module=ID). One question per page.
 * Each choice is saved as it is picked, so a dropped connection or a closed app loses nothing:
 * opening the same check or test again continues it. The phone never sees the marks.
 */
import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Body, Button, Card, Chip, ErrorText, Label, Loading, Meter, Notice, Screen, TextLink } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ASK_LABEL, clock, secondsLeft } from '@/lib/academy';
import { saveAnswer, startCheck, startTest, submitAttempt } from '@/lib/academy-queries';
import type { AcademyAttemptPayload } from '@/lib/database.types';

export default function TestScreen() {
  const { lesson, module } = useLocalSearchParams<{ lesson?: string; module?: string }>();
  const [payload, setPayload] = useState<AcademyAttemptPayload | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const open = lesson ? startCheck(lesson) : module ? startTest(module) : Promise.reject(new Error('Nothing to open.'));
    open
      .then((p) => alive && setPayload(p))
      .catch((e: Error) => alive && setOpenError(e.message));
    return () => {
      alive = false;
    };
  }, [lesson, module]);

  if (openError) {
    return (
      <Screen nested>
        <Stack.Screen options={{ title: lesson ? 'Video check' : 'Module test' }} />
        <Card style={{ gap: 10 }}>
          <Body weight="semibold">Not open yet</Body>
          <Body>{openError}</Body>
        </Card>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }
  if (!payload) return <Screen nested><Loading /></Screen>;
  return <Attempt payload={payload} />;
}

function Attempt({ payload }: { payload: AcademyAttemptPayload }) {
  const c = useTheme();
  const qc = useQueryClient();
  const isTest = payload.kind === 'test';
  const total = payload.questions.length;
  const [answers, setAnswers] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(payload.questions.map((q) => [q.id, q.chosen])),
  );
  const [index, setIndex] = useState(() => {
    const firstOpen = payload.questions.findIndex((q) => !q.chosen);
    return firstOpen === -1 ? total : firstOpen; // all answered → review page
  });
  // Server clock minus phone clock, so a wrong phone time cannot add minutes.
  const [offset] = useState(() => new Date(payload.now).getTime() - Date.now());
  const [left, setLeft] = useState(() => secondsLeft(payload.due_at, offset));
  const [saving, setSaving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answered = payload.questions.filter((q) => answers[q.id]).length;
  const onReview = index >= total;
  const q = onReview ? null : payload.questions[index];

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await submitAttempt(payload.attempt_id, answers);
      await qc.invalidateQueries({ queryKey: ['academy'] });
      router.replace({ pathname: '/academy/result', params: { attempt: res.attempt_id } });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const timeUp = useEffectEvent(() => {
    submit();
  });

  useEffect(() => {
    if (!payload.due_at) return;
    const t = setInterval(() => {
      const s = secondsLeft(payload.due_at, offset);
      setLeft(s);
      if (s === 0) {
        clearInterval(t);
        timeUp();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [payload.due_at, offset]);

  const pick = (questionId: string, optionId: string) => {
    setAnswers((a) => ({ ...a, [questionId]: optionId }));
    setSaving(questionId);
    setError(null);
    saveAnswer(payload.attempt_id, questionId, optionId)
      .catch((e: Error) => setError(`Your answer was kept on this phone but not saved yet: ${e.message}`))
      .finally(() => setSaving((s) => (s === questionId ? null : s)));
  };

  const lowTime = left != null && left <= 120;

  return (
    <Screen nested>
      <Stack.Screen options={{ title: isTest ? 'Module test' : 'Video check' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Label style={{ flex: 1 }}>
          {onReview ? 'Review your answers' : `Question ${index + 1} of ${total}`}
        </Label>
        {left != null ? (
          <Chip tone={lowTime ? 'attention' : 'neutral'}>{`${clock(left)} left`}</Chip>
        ) : (
          <Chip tone="neutral">No time limit</Chip>
        )}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Meter value={answered / Math.max(1, total)} />
      </View>

      {q ? (
        <>
          <Card style={{ gap: Spacing.three }}>
            <Chip tone="neutral">{`${ASK_LABEL[q.ask].name} · ${ASK_LABEL[q.ask].hint}`}</Chip>
            <Text style={{ fontFamily: FontFamily.serif, fontSize: 20, lineHeight: 27, color: c.text }}>{q.prompt}</Text>
            <View style={{ gap: 10 }}>
              {q.options.map((o, i) => {
                const on = answers[q.id] === o.id;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => pick(q.id, o.id)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      padding: 14,
                      borderRadius: Radius.tile,
                      borderWidth: 2,
                      borderColor: on ? c.primary : c.line,
                      backgroundColor: on ? c.primarySoft : c.card,
                      opacity: pressed ? 0.8 : 1,
                    })}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: on ? c.primary : c.track,
                      }}>
                      <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: 13, color: on ? c.onPrimary : c.textSecondary }}>
                        {String.fromCharCode(65 + i)}
                      </Text>
                    </View>
                    <Body style={{ flex: 1 }} weight={on ? 'medium' : 'regular'}>
                      {o.label}
                    </Body>
                  </Pressable>
                );
              })}
            </View>
            {saving === q.id ? <Body muted size={13}>Saving…</Body> : null}
          </Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button label="Back" variant="secondary" disabled={index === 0} onPress={() => setIndex((i) => i - 1)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label={index === total - 1 ? 'Review' : 'Next'}
                variant={answers[q.id] ? 'primary' : 'secondary'}
                onPress={() => setIndex((i) => i + 1)}
              />
            </View>
          </View>
        </>
      ) : (
        <>
          <Card style={{ paddingVertical: Spacing.one }}>
            {payload.questions.map((x, i) => (
              <Pressable
                key={x.id}
                onPress={() => setIndex(i)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: 12,
                  borderTopWidth: i === 0 ? 0 : 2,
                  borderTopColor: c.line,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Body muted size={13} style={{ width: 24 }}>{`${i + 1}.`}</Body>
                <Text numberOfLines={2} style={{ flex: 1, fontFamily: FontFamily.sans, fontSize: 15, color: c.text }}>
                  {x.prompt}
                </Text>
                {answers[x.id] ? <Chip>Answered</Chip> : <Chip tone="attention">Not answered</Chip>}
              </Pressable>
            ))}
          </Card>
          {answered < total ? (
            <Notice>{`${total - answered} not answered. An empty answer gets 0 marks. Tap a question to answer it.`}</Notice>
          ) : (
            <Notice>All answered. You can still change any answer before you submit.</Notice>
          )}
          {isTest ? (
            <Body muted size={13}>
              Once you submit, this attempt is used. Your score, badge and the parts to rewatch show next.
            </Body>
          ) : null}
          <Button label={busy ? 'Checking…' : 'Submit answers'} busy={busy} onPress={() => submit()} />
          <TextLink label="Back to the questions" onPress={() => setIndex(total - 1)} />
        </>
      )}

      {error ? <ErrorText>{error}</ErrorText> : null}
      {left === 0 ? <Notice>Time is up. Your answers are being submitted.</Notice> : null}
    </Screen>
  );
}
