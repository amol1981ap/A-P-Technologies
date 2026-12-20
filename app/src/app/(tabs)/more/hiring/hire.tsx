import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, ChipPicker, ErrorText, Field, Header, Label, Loading, Notice, Row, Screen, Segmented } from '@/components/ui';
import { useAcademyPaths } from '@/lib/academy-queries';
import { formatDate } from '@/lib/calc';
import type { AppRole, HiringOnboardingStep } from '@/lib/database.types';
import { openWhatsApp } from '@/lib/hiring/messages';
import { useApplication, useCompleteHire, usePosition } from '@/lib/hiring/queries';
import { useTeam, useTeamAction } from '@/lib/queries';

export default function HireScreen() {
  return (
    <HiringGate title="Joining" ownerOnly>
      <Hire />
    </HiringGate>
  );
}

/** Same rule as private.hiring_due_from: "Day N" → start + N − 1, "Week N" → start + 7N − 1, else the first week. */
function dueFrom(start: string, label: string): string {
  const d = new Date(`${start}T00:00:00`);
  const nums = (label.match(/\d+/g) ?? []).map(Number);
  const n = nums.length ? Math.max(...nums) : 0;
  let add = 6;
  if (/^\s*day/i.test(label) && n) add = n - 1;
  else if (/^\s*week/i.test(label) && n) add = 7 * n - 1;
  d.setDate(d.getDate() + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const READABLE = 'abcdefghjkmnpqrstuvwxyz23456789';
function newPassword() {
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => READABLE[b % READABLE.length]).join('');
}

type StaffRole = Exclude<AppRole, 'owner'>;
const ROLE_LABEL: Record<StaffRole, string> = { sales: 'Sales', despatch: 'Despatch', factory: 'Factory' };

function Hire() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const team = useTeam();
  const paths = useAcademyPaths();
  const createLogin = useTeamAction();
  const complete = useCompleteHire();

  const app = data.data?.app;
  const candidate = data.data?.candidate;
  const offer = data.data?.offer;
  const pos = position.data;

  const [start, setStart] = useState<string | null>(null);
  const [how, setHow] = useState<'new' | 'existing'>('new');
  const [fullName, setFullName] = useState<string | null>(null);
  const [login, setLogin] = useState<string | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [password, setPassword] = useState(newPassword);
  const [existing, setExisting] = useState<string | null>(null);
  const [path, setPath] = useState<string | null | undefined>(undefined);
  const [createdUser, setCreatedUser] = useState<string | null>(null);
  const [done, setDone] = useState<{ tasks: number; path: string | null; login: string | null; start: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const staff = useMemo(() => (team.data ?? []).filter((p) => p.active && p.role !== 'owner'), [team.data]);
  const livePaths = useMemo(() => (paths.data ?? []).filter((p) => p.active), [paths.data]);

  if (data.isLoading || position.isLoading || team.isLoading || paths.isLoading) return <Loading />;
  if (!app || !candidate || !pos) return <Screen nested><ErrorText>{data.error?.message ?? 'Not found.'}</ErrorText></Screen>;

  if (done) {
    const startDay = done.start;
    const first = candidate.name.split(/\s+/)[0];
    const welcome = done.login
      ? `Namaste ${first}, welcome to A P Technologies! Your Control Centre login is ready.\nLogin: ${done.login}\nPassword: ${password}\nOpen the app, sign in and change the password. Your training and first-week plan are inside. See you on ${formatDate(startDay)}.`
      : `Namaste ${first}, welcome to A P Technologies! Your training and first-week plan are now in Control Centre. See you on ${formatDate(startDay)}.`;
    return (
      <Screen nested>
        <Header eyebrow="Joining" title={`${candidate.name} is hired`} />
        <Card style={{ gap: 10 }}>
          <Label>Done</Label>
          <Body>{`Joining ${formatDate(startDay)} · ${done.tasks} first-week task${done.tasks === 1 ? '' : 's'} created${done.path ? ` · Academy path “${livePaths.find((p) => p.id === done.path)?.title ?? 'assigned'}” starts the same day` : ''}.`}</Body>
          {done.login ? (
            <View style={{ gap: 4 }}>
              <Body weight="semibold">{`Login: ${done.login}`}</Body>
              <Body weight="semibold">{`Password: ${password}`}</Body>
              <Body muted size={13}>The password is shown only now. Send it, then they change it after signing in.</Body>
            </View>
          ) : null}
          <Button label="Send welcome on WhatsApp" onPress={() => openWhatsApp(candidate.phone, welcome).catch(() => undefined)} />
          <Button variant="secondary" label="Open candidate" onPress={() => router.replace({ pathname: '/more/hiring/candidate', params: { id: app.id } })} />
        </Card>
      </Screen>
    );
  }

  if (app.stage === 'hired') {
    return (
      <Screen nested>
        <Header eyebrow="Joining" title={candidate.name} />
        <Notice>{`Already hired${app.joined_on ? `, joining ${formatDate(app.joined_on)}` : ''}.`}</Notice>
      </Screen>
    );
  }
  if (offer?.status !== 'accepted') {
    return (
      <Screen nested>
        <Header eyebrow="Joining" title={candidate.name} />
        <Notice>The joining steps open once the offer is accepted.</Notice>
        <Button label="Open the offer" onPress={() => router.replace({ pathname: '/more/hiring/offer', params: { id: app.id } })} />
      </Screen>
    );
  }

  const startDay = start ?? offer.joining_date;
  const name = fullName ?? candidate.name;
  const loginId = login ?? candidate.phone;
  const pickedRole: StaffRole = role ?? (/sales/i.test(`${pos.department} ${pos.title}`) ? 'sales' : /despatch|dispatch|logistic/i.test(pos.department) ? 'despatch' : 'factory');
  const pickedPath = path === undefined ? (pos.academy_path_id && livePaths.some((p) => p.id === pos.academy_path_id) ? pos.academy_path_id : null) : path;
  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(startDay);

  const confirm = async () => {
    setError(null);
    if (!validStart) return setError('Joining date must look like 2027-01-04.');
    let user = how === 'existing' ? existing : createdUser;
    try {
      if (!user) {
        if (how === 'existing') return setError('Pick the team member.');
        if (!name.trim()) return setError('Add the full name.');
        const r = await createLogin.mutateAsync({ action: 'create', full_name: name.trim(), login: loginId.trim(), password, role: pickedRole });
        user = (r as { user_id?: string }).user_id ?? null;
        if (!user) return setError('The login was not created. Try again.');
        setCreatedUser(user);
      }
      const r = await complete.mutateAsync({ app: app.id, user, start: startDay, path: pickedPath });
      setDone({ ...r, login: how === 'new' ? loginId.trim() : null, start: startDay });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen nested>
      <Header eyebrow={`Joining · ${offer.designation}`} title={candidate.name} />
      <Body muted>One step: a Control Centre login, the Academy path and the first-week plan, all from the joining date, so training starts on day 1.</Body>

      <Card style={{ gap: 12 }}>
        <Label>Joining date</Label>
        <Field label="First working day" value={startDay} onChangeText={setStart} hint={validStart ? formatDate(startDay) : 'YYYY-MM-DD'} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Label>Control Centre login</Label>
        <Segmented
          options={[
            { value: 'new', label: 'Create a new login' },
            { value: 'existing', label: 'Already in the team' },
          ]}
          value={how}
          onChange={setHow}
        />
        {how === 'new' ? (
          createdUser ? (
            <Body>{`Login ${loginId} is created. Press Confirm again to finish.`}</Body>
          ) : (
            <>
              <Field label="Full name" value={name} onChangeText={setFullName} autoCapitalize="words" />
              <Field label="Login (mobile number or email)" value={loginId} onChangeText={setLogin} autoCapitalize="none" />
              <ChipPicker label="Role in Control Centre" options={(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} value={pickedRole} onChange={setRole} />
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                <View style={{ flex: 1 }}><Field label="First password" value={password} editable={false} /></View>
                <Button size="small" variant="secondary" label="New" onPress={() => setPassword(newPassword())} />
              </View>
              <Body muted size={13}>You will see this password once more after confirming, to send on WhatsApp.</Body>
            </>
          )
        ) : staff.length ? (
          <ChipPicker options={staff.map((p) => ({ value: p.id, label: p.full_name }))} value={existing} onChange={setExisting} />
        ) : (
          <Body muted>No team members yet. Create a new login instead.</Body>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <Label>Academy path</Label>
        {livePaths.length ? (
          <ChipPicker
            options={[...livePaths.map((p) => ({ value: p.id, label: p.title })), { value: 'none', label: 'No path for now' }]}
            value={pickedPath ?? 'none'}
            onChange={(v) => setPath(v === 'none' ? null : v)}
          />
        ) : (
          <Notice>No Academy paths yet. Build one in Academy › Studio; you can assign it later from there.</Notice>
        )}
      </Card>

      <Card style={{ paddingVertical: 6 }}>
        <View style={{ paddingTop: 8 }}><Label>First-week plan (becomes tasks)</Label></View>
        {pos.onboarding.length ? (
          pos.onboarding.map((s: HiringOnboardingStep, i) => (
            <Row key={`${s.day}-${i}`} first={i === 0}>
              <Body muted size={13} style={{ width: 92 }}>{validStart ? formatDate(dueFrom(startDay, s.day)) : s.day}</Body>
              <View style={{ flex: 1 }}>
                <Body size={14} weight="medium">{s.day}</Body>
                <Body size={14}>{s.what}</Body>
              </View>
            </Row>
          ))
        ) : (
          <Body muted style={{ paddingVertical: 8 }}>No first-week plan in this position yet. Add it in the hiring bible.</Body>
        )}
      </Card>

      <ErrorText>{error}</ErrorText>
      <Button label="Confirm joining" onPress={confirm} busy={createLogin.isPending || complete.isPending} />
    </Screen>
  );
}
