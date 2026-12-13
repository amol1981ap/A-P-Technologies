/**
 * Result of a video check or module test (?attempt=ID): the score, the badge, the Attitude /
 * Skill / Knowledge split, and, when not passed, exactly which parts of which videos to rewatch.
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { BadgePill } from '@/components/academy/badge';
import { Body, Button, Card, Chip, ErrorText, Header, Label, LinkRow, Loading, Meter, Notice, Screen } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ASK_LABEL, ASK_ORDER, BADGE, span, whenText } from '@/lib/academy';
import { useAttemptResult, useLesson, useModule } from '@/lib/academy-queries';
import type { AcademyResult } from '@/lib/database.types';

export default function ResultScreen() {
  const { attempt } = useLocalSearchParams<{ attempt: string }>();
  const r = useAttemptResult(attempt);
  const mod = useModule(r.data?.module_id);
  const lesson = useLesson(r.data?.kind === 'check' ? (r.data.lesson_id ?? undefined) : undefined);

  if (r.isLoading) return <Screen nested><Loading /></Screen>;
  if (r.error || !r.data) {
    return <Screen nested><ErrorText>{r.error ? (r.error as Error).message : 'This result could not be found.'}</ErrorText></Screen>;
  }
  const res = r.data;
  const isTest = res.kind === 'test';
  const where = isTest ? (mod.data?.title ?? 'Module test') : (lesson.data?.lesson.title ?? 'Video check');

  return (
    <Screen nested>
      <Stack.Screen options={{ title: isTest ? 'Test result' : 'Check result' }} />
      <Header eyebrow={isTest ? `Module test · ${where}` : `Video check · ${where}`} title={res.passed ? 'Passed' : 'Not passed yet'} />
      <ScoreCard res={res} />
      {isTest && Object.keys(res.ask).length ? <AskSplit res={res} /> : null}
      {res.passed ? <Passed res={res} where={where} /> : <NotPassed res={res} />}
    </Screen>
  );
}

function ScoreCard({ res }: { res: AcademyResult }) {
  const c = useTheme();
  const isTest = res.kind === 'test';
  const need = isTest ? `Pass mark ${res.pass_mark}` : `Pass at ${res.check_pass} of ${res.check_questions}`;
  return (
    <View style={{ backgroundColor: res.passed ? c.primary : c.card, borderRadius: Radius.card, padding: Spacing.four, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Text style={{ fontFamily: FontFamily.serif, fontSize: 56, lineHeight: 60, color: res.passed ? c.onPrimary : c.text }}>
          {res.score}
        </Text>
        <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 20, marginBottom: 8, color: res.passed ? c.heroSubtext : c.textSecondary }}>
          {`/ ${res.max_score}`}
        </Text>
        <View style={{ flex: 1 }} />
        {res.badge ? <BadgePill badge={res.badge} /> : null}
      </View>
      <Text style={{ fontFamily: FontFamily.sans, fontSize: 14, color: res.passed ? c.heroSubtext : c.textSecondary }}>
        {`${need} · ${new Date(res.submitted_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`}
      </Text>
    </View>
  );
}

/** Marks per part out of the module's weights (A 20 · S 30 · K 50 by default). */
function AskSplit({ res }: { res: AcademyResult }) {
  const parts = ASK_ORDER.filter((a) => res.ask[a]);
  const wsum = parts.reduce((s, a) => s + (res.ask[a]!.weight || 0), 0) || 1;
  return (
    <Card style={{ gap: 12 }}>
      <Label>Your marks by part</Label>
      {parts.map((a) => {
        const p = res.ask[a]!;
        const outOf = Math.round((100 * p.weight) / wsum);
        const got = p.max ? Math.round((outOf * p.got) / p.max) : 0;
        return (
          <View key={a} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Body weight="semibold" style={{ flex: 1 }}>{ASK_LABEL[a].name}</Body>
              <Body weight="semibold">{`${got} / ${outOf}`}</Body>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Meter value={outOf ? got / outOf : 0} tone={p.max && p.got / p.max < 0.6 ? 'attention' : 'calm'} />
            </View>
            <Body muted size={13}>{ASK_LABEL[a].hint}</Body>
          </View>
        );
      })}
    </Card>
  );
}

function Passed({ res, where }: { res: AcademyResult; where: string }) {
  const isTest = res.kind === 'test';
  return (
    <>
      <Notice>
        {isTest
          ? `Well done. ${where} is complete${res.badge ? ` with a ${BADGE[res.badge].label} badge` : ''}. You earned 100 points and a certificate.`
          : 'Well done. This video is complete and you earned 10 points. Move on to the next one.'}
      </Notice>
      {res.missed.length ? <RewatchList res={res} title="Worth a second look (optional)" /> : null}
      {isTest ? <Button label="See my certificate and points" variant="secondary" onPress={() => router.push('/academy/rewards')} /> : null}
      <Button label="Back to my training" onPress={() => router.navigate('/academy')} />
    </>
  );
}

function NotPassed({ res }: { res: AcademyResult }) {
  const isTest = res.kind === 'test';
  const rec = res.record;
  const left = rec ? Math.max(0, rec.max_attempts - rec.attempts_used) : null;
  return (
    <>
      {res.missed.length ? (
        <RewatchList res={res} title="Rewatch these parts first" />
      ) : null}
      <Card style={{ gap: 8 }}>
        <Label>What happens next</Label>
        {isTest && rec ? (
          rec.locked ? (
            <Body>All {rec.max_attempts} attempts are used. Your manager has been told and will talk with you, then open the test again.</Body>
          ) : (
            <>
              <Body>{`${left} of ${rec.max_attempts} attempts left.`}</Body>
              <Body>
                {res.missed.length ? 'Rewatch the parts above. ' : ''}
                {rec.next_at ? `The next attempt opens ${whenText(rec.next_at)}.` : 'The next attempt opens once the rewatch is done.'}
              </Body>
            </>
          )
        ) : (
          <Body>
            {res.missed.length
              ? 'Rewatch the parts above. The check opens again as soon as you have watched them, with fresh questions.'
              : 'Take the check again whenever you are ready. The questions change each time.'}
          </Body>
        )}
      </Card>
      <Button label="Back to my training" variant="secondary" onPress={() => router.navigate('/academy')} />
    </>
  );
}

function RewatchList({ res, title }: { res: AcademyResult; title: string }) {
  // One row per video part; several missed questions from the same part show once.
  const seen = new Set<string>();
  const rows = res.missed.filter((m) => {
    const k = `${m.lesson_id}:${m.start ?? 'all'}:${m.end ?? ''}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return (
    <>
      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>{title}</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {rows.map((m, i) => (
          <LinkRow
            key={`${m.lesson_id}-${m.start}-${i}`}
            first={i === 0}
            title={m.lesson_title}
            detail={`${span(m.start, m.end)} · ${ASK_LABEL[m.ask].name}`}
            right={<Chip tone="attention">Rewatch</Chip>}
            onPress={() =>
              router.push({ pathname: '/academy/lesson', params: { id: m.lesson_id, ...(m.start != null ? { at: String(m.start) } : {}) } })
            }
          />
        ))}
      </Card>
    </>
  );
}
