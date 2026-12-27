import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, ErrorText, Field, Header, Label, Loading, Screen, Segmented } from '@/components/ui';
import type { HiringL2Group, HiringOnboardingStep, HiringPosition } from '@/lib/database.types';
import { usePosition, useSavePosition } from '@/lib/hiring/queries';

export default function PositionEditScreen() {
  return (
    <HiringGate title="Edit position" ownerOnly>
      <Loader />
    </HiringGate>
  );
}

function Loader() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const position = usePosition(id);
  if (id && position.isLoading) return <Loading />;
  return <Editor key={id ?? 'new'} p={position.data ?? null} />;
}

const lines = (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean);
const joinLines = (a: string[]) => a.join('\n');
const num = (t: string) => (t.trim() === '' ? null : Math.max(0, Math.round(Number(t.replace(/[^\d]/g, '')) || 0)));
const numText = (n: number | null) => (n == null ? '' : String(n));
const slugOf = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Round 2 groups as text: a title line, then one check per line, "KO: ..." for a knockout; blank line between groups. */
function groupsToText(g: HiringL2Group[]) {
  return g.map((x) => [x.title, ...x.checks, ...(x.knockout ? [`KO: ${x.knockout}`] : [])].join('\n')).join('\n\n');
}
function textToGroups(t: string): HiringL2Group[] {
  return t
    .split(/\n\s*\n/)
    .map((block) => lines(block))
    .filter((b) => b.length)
    .map(([title, ...rest]) => {
      const ko = rest.find((r) => /^KO:/i.test(r));
      return { title, checks: rest.filter((r) => r !== ko), ...(ko ? { knockout: ko.replace(/^KO:\s*/i, '') } : {}) };
    });
}
function stepsToText(s: HiringOnboardingStep[]) {
  return s.map((x) => `${x.day} — ${x.what}`).join('\n');
}
function textToSteps(t: string): HiringOnboardingStep[] {
  return lines(t).map((l) => {
    const m = l.split(/\s+[—–-]\s+|:\s+/);
    return m.length > 1 ? { day: m[0], what: m.slice(1).join(' — ') } : { day: '', what: l };
  });
}

function Editor({ p }: { p: HiringPosition | null }) {
  const save = useSavePosition();
  const [title, setTitle] = useState(p?.title ?? '');
  const [department, setDepartment] = useState(p?.department ?? '');
  const [status, setStatus] = useState<HiringPosition['status']>(p?.status ?? 'draft');
  const [oneLiner, setOneLiner] = useState(p?.one_liner ?? '');
  const [about, setAbout] = useState(p?.about ?? '');
  const [location, setLocation] = useState(p?.location ?? 'Panvel, Navi Mumbai');
  const [workMode, setWorkMode] = useState(p?.work_mode ?? 'On site');
  const [timings, setTimings] = useState(p?.timings ?? '');
  const [experience, setExperience] = useState(p?.experience ?? '');
  const [payMin, setPayMin] = useState(numText(p?.pay_min ?? null));
  const [payMax, setPayMax] = useState(numText(p?.pay_max ?? null));
  const [payFlag, setPayFlag] = useState(numText(p?.pay_flag_above ?? null));
  const [incentive, setIncentive] = useState(p?.incentive ?? '');
  const [jd, setJd] = useState(joinLines(p?.jd ?? []));
  const [req, setReq] = useState(joinLines(p?.requirements ?? []));
  const [filters, setFilters] = useState(joinLines(p?.hard_filters ?? []));
  const [sourcing, setSourcing] = useState(joinLines(p?.sourcing ?? []));
  const [green, setGreen] = useState(joinLines(p?.green_flags ?? []));
  const [red, setRed] = useState(joinLines(p?.red_flags ?? []));
  const [l2Kind, setL2Kind] = useState<HiringPosition['l2_kind']>(p?.l2_kind ?? 'roleplay');
  const [l2Brief, setL2Brief] = useState(p?.l2_brief ?? '');
  const [groups, setGroups] = useState(groupsToText(p?.l2_groups ?? []));
  const [steps, setSteps] = useState(stepsToText(p?.onboarding ?? []));
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    if (title.trim().length < 2) return setError('Give the position a title.');
    const min = num(payMin);
    const max = num(payMax);
    if (min != null && max != null && max < min) return setError('The top of the pay range is below the bottom.');
    const patch: Partial<HiringPosition> = {
      title: title.trim(),
      department: department.trim(),
      status,
      one_liner: oneLiner.trim(),
      about: about.trim(),
      location: location.trim(),
      work_mode: workMode.trim(),
      timings: timings.trim(),
      experience: experience.trim(),
      pay_min: min,
      pay_max: max,
      pay_flag_above: num(payFlag),
      incentive: incentive.trim(),
      jd: lines(jd),
      requirements: lines(req),
      hard_filters: lines(filters),
      sourcing: lines(sourcing),
      green_flags: lines(green),
      red_flags: lines(red),
      l2_kind: l2Kind,
      l2_brief: l2Brief.trim(),
      l2_groups: textToGroups(groups),
      onboarding: textToSteps(steps),
      ...(p ? {} : { slug: slugOf(title) || `position-${Date.now()}` }),
    };
    save.mutate(
      { id: p?.id, patch },
      { onSuccess: (id) => router.replace({ pathname: '/more/hiring/position', params: { id } }), onError: (e) => setError(e.message) },
    );
  };

  return (
    <Screen nested>
      <Header eyebrow="Hiring bible" title={p ? `Edit ${p.title}` : 'New position'} />
      <Body muted>Lists take one item per line. The universal questions, scoring and rules are not edited here — they are the same for every position.</Body>

      <Label>About the role</Label>
      <Card style={{ gap: 14 }}>
        <Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="words" />
        <Segmented
          label="Status"
          options={[
            { value: 'open', label: 'Hiring now' },
            { value: 'draft', label: 'Draft' },
            { value: 'closed', label: 'Closed' },
          ]}
          value={status}
          onChange={setStatus}
        />
        <Field label="Department" value={department} onChangeText={setDepartment} />
        <Field label="One line" value={oneLiner} onChangeText={setOneLiner} />
        <Field label="About the role" value={about} onChangeText={setAbout} multiline />
        <Field label="Location" value={location} onChangeText={setLocation} />
        <Field label="Work mode" value={workMode} onChangeText={setWorkMode} hint="e.g. On site · Field + phone" />
        <Field label="Timings" value={timings} onChangeText={setTimings} hint="e.g. 9:30 to 6:30, Monday to Saturday" />
        <Field label="Experience" value={experience} onChangeText={setExperience} hint="e.g. 1–3 years, freshers welcome" />
        <Field label="Where to find people" value={sourcing} onChangeText={setSourcing} multiline />
      </Card>

      <Label>Job description</Label>
      <Card style={{ gap: 14 }}>
        <Field label="What they do (one per line)" value={jd} onChangeText={setJd} multiline />
      </Card>

      <Label>Requirements & pay</Label>
      <Card style={{ gap: 14 }}>
        <Field label="Requirements" value={req} onChangeText={setReq} multiline />
        <Field label="Hard filters (reject before the call)" value={filters} onChangeText={setFilters} multiline />
        <Field label="Pay from (₹ per month)" value={payMin} onChangeText={setPayMin} keyboard="numeric" />
        <Field label="Pay up to (₹ per month)" value={payMax} onChangeText={setPayMax} keyboard="numeric" />
        <Field label="Flag if they expect more than (₹)" value={payFlag} onChangeText={setPayFlag} keyboard="numeric" />
        <Field label="Incentive" value={incentive} onChangeText={setIncentive} multiline />
      </Card>

      <Label>Green & red flags</Label>
      <Card style={{ gap: 14 }}>
        <Field label="Green flags" value={green} onChangeText={setGreen} multiline />
        <Field label="Red flags" value={red} onChangeText={setRed} multiline />
      </Card>

      <Label>Round 2</Label>
      <Card style={{ gap: 14 }}>
        <Segmented
          label="Kind"
          options={[
            { value: 'roleplay', label: 'Role play' },
            { value: 'written', label: 'Written task' },
            { value: 'practical', label: 'Hands-on' },
          ]}
          value={l2Kind}
          onChange={setL2Kind}
        />
        <Field label="Brief" value={l2Brief} onChangeText={setL2Brief} multiline />
        <Field label="What to check" value={groups} onChangeText={setGroups} multiline hint="A title line, then one check per line. Start a line with “KO:” for a knockout. Leave a blank line between groups." />
      </Card>

      <Label>First weeks</Label>
      <Card style={{ gap: 14 }}>
        <Field label="Onboarding steps" value={steps} onChangeText={setSteps} multiline hint="One per line: “Day 1 — what happens”" />
      </Card>

      <ErrorText>{error}</ErrorText>
      <Button label={p ? 'Save position' : 'Create position'} onPress={submit} busy={save.isPending} />
      {p ? <Body muted size={12} style={{ textAlign: 'center' }}>Skills questions are edited from the bible, section 05.</Body> : null}
    </Screen>
  );
}
