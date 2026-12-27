import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, Chip, ChipPicker, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { HiringPosition, HiringQuestion } from '@/lib/database.types';
import { SHARE_CHANNELS, copyOrShare, jobLink } from '@/lib/hiring/links';
import { usePosition, useQuestions } from '@/lib/hiring/queries';
import { AREA_LABEL, WEIGHTS, rupees } from '@/lib/hiring/scoring';

export default function PositionScreen() {
  return (
    <HiringGate title="Hiring bible">
      <Bible />
    </HiringGate>
  );
}

type Section = 'about' | 'jd' | 'needs' | 'process' | 'questions' | 'flags' | 'rules' | 'salary' | 'round2' | 'onboarding';
const SECTIONS: { value: Section; label: string; universal?: boolean }[] = [
  { value: 'about', label: '01 About the role' },
  { value: 'jd', label: '02 Job description' },
  { value: 'needs', label: '03 Requirements & pay' },
  { value: 'process', label: '04 Hiring process', universal: true },
  { value: 'questions', label: '05 L1 questions' },
  { value: 'flags', label: '06 Green & red flags' },
  { value: 'rules', label: '07 Decision rules', universal: true },
  { value: 'salary', label: '08 Salary talk', universal: true },
  { value: 'round2', label: '09 Round 2' },
  { value: 'onboarding', label: '10 First weeks' },
];

function Bible() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOwner } = useAuth();
  const position = usePosition(id);
  const questions = useQuestions(id, isOwner);
  const [section, setSection] = useState<Section>('about');

  if (position.isLoading || questions.isLoading) return <Loading />;
  const p = position.data;
  if (!p) return <Screen nested><ErrorText>{position.error?.message ?? 'Position not found.'}</ErrorText></Screen>;
  const current = SECTIONS.find((s) => s.value === section)!;

  return (
    <Screen nested>
      <Header eyebrow="Hiring bible" title={p.title} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip tone={p.status === 'open' ? 'calm' : 'neutral'}>{p.status === 'open' ? 'Hiring now' : p.status === 'draft' ? 'Draft' : 'Closed'}</Chip>
        {p.department ? <Chip tone="neutral">{p.department}</Chip> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {isOwner ? <View style={{ flex: 1 }}><Button size="small" variant="secondary" label="Edit position" onPress={() => router.push({ pathname: '/more/hiring/position-edit', params: { id: p.id } })} /></View> : null}
        {p.status === 'open' ? <View style={{ flex: 1 }}><Button size="small" label="+ Add candidate" onPress={() => router.push({ pathname: '/more/hiring/add', params: { position: p.id } })} /></View> : null}
      </View>

      {p.status === 'open' ? <ShareJob p={p} /> : null}

      <ChipPicker options={SECTIONS.map((s) => ({ value: s.value, label: s.label }))} value={section} onChange={setSection} />

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>{current.label}</Label>
          <Chip tone={current.universal ? 'neutral' : 'calm'}>{current.universal ? 'Same for every position' : 'Written for this position'}</Chip>
        </View>
        <SectionBody section={section} p={p} questions={questions.data ?? []} isOwner={isOwner} />
      </Card>
    </Screen>
  );
}

type Channel = (typeof SHARE_CHANNELS)[number]['src'];

/** One link per place the job is posted, so every application shows where it came from. */
function ShareJob({ p }: { p: HiringPosition }) {
  const [src, setSrc] = useState<Channel>('whatsapp');
  const [done, setDone] = useState<string | null>(null);
  const link = jobLink(p.slug, src);
  const post = `We are hiring: ${p.title} at A P Technovation (GFRP rebar manufacturer, Maharashtra). ${p.one_liner} Apply here: ${link}`;
  return (
    <Card style={{ gap: 10 }}>
      <Label>Job link for posting</Label>
      <Body muted size={13}>Pick where you will post it. Applications from this link are tagged with that source, and each applicant gets the values test straight away.</Body>
      <ChipPicker options={SHARE_CHANNELS.map((c) => ({ value: c.src, label: c.label }))} value={src} onChange={(v) => { setSrc(v); setDone(null); }} />
      <Body size={13}>{link}</Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button size="small" variant="secondary" label={done ?? 'Copy link'} onPress={() => copyOrShare(link).then((r) => setDone(r === 'copied' ? 'Copied ✓' : r === 'shared' ? 'Shared ✓' : 'Could not copy'))} />
        </View>
        <View style={{ flex: 1 }}>
          <Button size="small" label="Post on WhatsApp" onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(post)}`).catch(() => undefined)} />
        </View>
      </View>
    </Card>
  );
}

function List({ items, empty }: { items: string[]; empty?: string }) {
  if (!items.length) return <Body muted>{empty ?? 'Not written yet.'}</Body>;
  return <View style={{ gap: 6 }}>{items.map((t) => <Body key={t}>{`• ${t}`}</Body>)}</View>;
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Body weight="semibold">{title}</Body>
      {children}
    </View>
  );
}

function SectionBody({ section, p, questions, isOwner }: { section: Section; p: HiringPosition; questions: HiringQuestion[]; isOwner: boolean }) {
  switch (section) {
    case 'about':
      return (
        <>
          {p.one_liner ? <Body weight="medium" size={17}>{p.one_liner}</Body> : null}
          <Body>{p.about || 'Not written yet.'}</Body>
          <Body muted>{[p.location, p.work_mode, p.timings, p.experience && `Experience: ${p.experience}`].filter(Boolean).join(' · ')}</Body>
          <Part title="Where to find people"><List items={p.sourcing} /></Part>
        </>
      );
    case 'jd':
      return <List items={p.jd} />;
    case 'needs':
      return (
        <>
          <Part title="Requirements"><List items={p.requirements} /></Part>
          <Part title="Hard filters (reject before the call)"><List items={p.hard_filters} /></Part>
          <Part title="Pay">
            <Body>{p.pay_min != null || p.pay_max != null ? `${rupees(p.pay_min)} – ${rupees(p.pay_max)} per month` : 'Pay range not set yet.'}</Body>
            {p.pay_flag_above != null ? <Body muted>{`Flag anyone expecting more than ${rupees(p.pay_flag_above)}.`}</Body> : null}
            {p.incentive ? <Body>{`Incentive: ${p.incentive}`}</Body> : null}
          </Part>
        </>
      );
    case 'process':
      return (
        <List
          items={[
            'Apply — name, mobile, position (careers page or added by the team).',
            'Values test — 20 minutes online, in English, Hindi or Marathi (coming in phase 2).',
            'L1 call — 20 minutes, the questions in section 05, scored 1–5 while you listen.',
            'Round 2 — with the owner: the practical task in section 09, then the career walk-through.',
            'Offer — letter, joining date, documents; then Control Centre login and Academy path.',
            'Every candidate hears back the same day, at every step — yes, no or hold.',
          ]}
        />
      );
    case 'questions': {
      const uni = questions.filter((q) => !q.position_id);
      const own = questions.filter((q) => q.position_id);
      const row = (q: HiringQuestion, i: number) => (
        <LinkRow
          key={q.id}
          first={i === 0}
          title={`${q.code} · ${q.title}`}
          detail={`${AREA_LABEL[q.area]} · ${q.seconds} sec${q.knockout === 'score_one' ? ' · KO if 1' : q.knockout === 'checkbox' ? ` · KO: ${q.knockout_label}` : ''}${q.active ? '' : ' · switched off'}`}
          onPress={isOwner ? () => router.push({ pathname: '/more/hiring/question-edit', params: { id: q.id } }) : undefined}
        />
      );
      return (
        <>
          <Part title={`Universal · same for every position (${uni.length})`}>
            <View>{uni.map(row)}</View>
          </Part>
          <Part title={`Skills · ${p.title} (${own.length})`}>
            {own.length ? <View>{own.map(row)}</View> : <Body muted>No skills questions yet.</Body>}
          </Part>
          {isOwner ? <Button size="small" variant="secondary" label="+ Add skills question" onPress={() => router.push({ pathname: '/more/hiring/question-edit', params: { position: p.id } })} /> : null}
        </>
      );
    }
    case 'flags':
      return (
        <>
          <Part title="Green flags"><List items={p.green_flags} /></Part>
          <Part title="Red flags"><List items={p.red_flags} /></Part>
        </>
      );
    case 'rules': {
      const e = WEIGHTS.experienced;
      const f = WEIGHTS.fresher;
      const pct = (n: number) => `${Math.round(n * 100)}`;
      return (
        <List
          items={[
            `Experienced: Will ${pct(e.will)} · Values ${pct(e.values)} · Results ${pct(e.results)} · Skills ${pct(e.skills)}.`,
            `Fresher: Will ${pct(f.will)} · Values ${pct(f.values)} · Results ${pct(f.results)} · Skills ${pct(f.skills)}.`,
            'Band A — 80 or more: move to round 2.',
            'Band B — 65 to 79: hold and compare with others.',
            'Band C — below 65: not selected.',
            'Whatever the total, these reject: Will below 50%, Values below 50%, a knockout question scored 1, or a knockout box ticked.',
            'Hire for will and values, check results, teach the skills.',
          ]}
        />
      );
    }
    case 'salary':
      return (
        <List
          items={[
            'Talk about pay only after the questions.',
            'Ask what they earn now (fixed and incentive) and what they expect. Never say a number first.',
            'If the expectation is in the range, say it fits and move on.',
            'If it is above, say the range plainly and ask if they still want to go ahead. The owner decides any exception.',
          ]}
        />
      );
    case 'round2':
      return (
        <>
          <Body>{p.l2_brief || 'Round 2 not written yet.'}</Body>
          {p.l2_groups.map((g) => (
            <Part key={g.title} title={g.title}>
              <List items={g.checks} />
              {g.knockout ? <Chip tone="attention">{`Knockout: ${g.knockout}`}</Chip> : null}
            </Part>
          ))}
        </>
      );
    case 'onboarding':
      return p.onboarding.length ? (
        <View style={{ gap: 8 }}>
          {p.onboarding.map((o) => (
            <View key={o.day} style={{ flexDirection: 'row', gap: Spacing.three }}>
              <Body weight="semibold" style={{ width: 90 }}>{o.day}</Body>
              <Body style={{ flex: 1 }}>{o.what}</Body>
            </View>
          ))}
        </View>
      ) : (
        <Body muted>Not written yet.</Body>
      );
  }
}
