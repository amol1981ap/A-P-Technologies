import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { HiringGate } from '@/components/hiring-gate';
import { Button, Card, ChipPicker, ErrorText, Field, Header, Loading, Notice, Screen, Segmented } from '@/components/ui';
import type { HiringProfileKind } from '@/lib/database.types';
import { SOURCES } from '@/lib/hiring/labels';
import { useAddCandidate, usePositions } from '@/lib/hiring/queries';
import { cleanPhone, isPhone, rupees } from '@/lib/hiring/scoring';

export default function AddCandidate() {
  return (
    <HiringGate title="Add candidate">
      <AddForm />
    </HiringGate>
  );
}

const num = (t: string) => (t.trim() === '' ? null : Math.max(0, Math.round(Number(t.replace(/[^\d.]/g, '')) || 0)));

function AddForm() {
  const params = useLocalSearchParams<{ position?: string }>();
  const positions = usePositions();
  const add = useAddCandidate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState<string | null>(params.position ?? null);
  const [source, setSource] = useState<string>('referral');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [profile, setProfile] = useState<HiringProfileKind>('experienced');
  const [current, setCurrent] = useState('');
  const [expected, setExpected] = useState('');
  const [notice, setNotice] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (positions.isLoading) return <Loading />;
  const choices = (positions.data ?? []).filter((p) => p.status !== 'closed');
  const pos = (positions.data ?? []).find((p) => p.id === (position ?? choices.find((c) => c.status === 'open')?.id));
  const exp = num(expected);
  const overPay = pos?.pay_flag_above != null && exp != null && exp > pos.pay_flag_above;

  const save = () => {
    setError(null);
    const ph = cleanPhone(phone);
    if (name.trim().length < 2) return setError('Write the candidate’s name.');
    if (!isPhone(ph)) return setError('Enter a 10-digit mobile number.');
    if (!pos) return setError('Pick the position.');
    add.mutate(
      {
        name: name.trim(),
        phone: ph,
        position: pos.id,
        email: email.trim(),
        city: city.trim(),
        source,
        profile,
        currentCtc: num(current),
        expectedCtc: exp,
        noticeDays: num(notice),
        notes: notes.trim(),
      },
      {
        onSuccess: (id) => router.replace({ pathname: '/more/hiring/candidate', params: { id } }),
        onError: (e) => setError(e.message),
      },
    );
  };

  return (
    <Screen nested>
      <Header eyebrow="Hiring" title="Add candidate" />
      <Card style={{ gap: 14 }}>
        <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
        <Field label="Mobile" value={phone} onChangeText={setPhone} keyboard="phone-pad" autoComplete="tel" hint="10 digits. The same number is never added twice." />
        <ChipPicker
          label="Position"
          options={choices.map((p) => ({ value: p.id, label: p.status === 'open' ? p.title : `${p.title} (draft)` }))}
          value={pos?.id ?? null}
          onChange={setPosition}
        />
        <ChipPicker label="Where they came from" options={SOURCES.map((s) => ({ value: s.value, label: s.label }))} value={source} onChange={setSource} />
        <Segmented
          label="Experience"
          options={[
            { value: 'experienced', label: 'Experienced' },
            { value: 'fresher', label: 'Fresher' },
          ]}
          value={profile}
          onChange={setProfile}
        />
        <Field label="City" value={city} onChangeText={setCity} autoCapitalize="words" />
        <Field label="Email (optional)" value={email} onChangeText={setEmail} keyboard="email-address" autoCapitalize="none" />
      </Card>

      <Card style={{ gap: 14 }}>
        <Field label="Current pay per month (₹)" value={current} onChangeText={setCurrent} keyboard="numeric" />
        <Field
          label="Expected pay per month (₹)"
          value={expected}
          onChangeText={setExpected}
          keyboard="numeric"
          hint={pos?.pay_min != null && pos?.pay_max != null ? `Range for ${pos.title}: ${rupees(pos.pay_min)} – ${rupees(pos.pay_max)}` : 'Never say a number first on the call.'}
        />
        {overPay ? <Notice>{`${rupees(exp)} is above the ${rupees(pos!.pay_flag_above)} limit for this position.`}</Notice> : null}
        <Field label="Notice period (days)" value={notice} onChangeText={setNotice} keyboard="numeric" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      </Card>

      <ErrorText>{error}</ErrorText>
      <Button label="Add candidate" onPress={save} busy={add.isPending} />
    </Screen>
  );
}
