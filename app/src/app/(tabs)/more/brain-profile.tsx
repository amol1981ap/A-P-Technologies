import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Body, Button, Card, Empty, ErrorText, Label, Loading, Notice, Row, Screen } from '@/components/ui';
import { FontFamily, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { formatUsd, useAnalyseLeads, useBrainProfile, useBrainUsage, useSaveBrainProfile } from '@/lib/brain-queries';
import { useTeam } from '@/lib/queries';

/** Owner only: the page about the business the Brain reads before every answer, and what it costs. */
export default function BrainProfileScreen() {
  const { isOwner } = useAuth();
  const profile = useBrainProfile();
  if (!isOwner) return <Screen nested><Empty title="Owner only" detail="Only the owner can change what the Brain knows about the business." /></Screen>;
  if (profile.isLoading) return <Loading />;
  if (!profile.data) return <Screen nested><ErrorText>{profile.error?.message ?? 'Could not load the profile.'}</ErrorText></Screen>;
  return <ProfileForm key={profile.data.updated_at} initial={profile.data.profile} updatedAt={profile.data.updated_at} />;
}

function ProfileForm({ initial, updatedAt }: { initial: string; updatedAt: string }) {
  const { profile: me } = useAuth();
  const c = useTheme();
  const save = useSaveBrainProfile();
  const usage = useBrainUsage();
  const team = useTeam();
  const analyse = useAnalyseLeads();
  const [text, setText] = useState(initial);
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(false);
  const [readMsg, setReadMsg] = useState('');

  async function submit() {
    setMsg('');
    setSaved(false);
    if (text.trim().length < 50) return setMsg('Write at least a few lines about the business.');
    try {
      await save.mutateAsync({ profile: text.trim(), by: me!.id });
      setSaved(true);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function readAll() {
    setReadMsg('');
    try {
      const r = await analyse.mutateAsync(undefined);
      setReadMsg(
        r.leads === 0
          ? 'Every open lead already has an up-to-date read.'
          : `Read ${r.done} of ${r.leads} lead${r.leads === 1 ? '' : 's'}${r.failed ? ` (${r.failed} failed, try again)` : ''} for ${formatUsd(r.cost_usd)}.` +
              (r.leads >= 30 ? ' Press again for the next 30.' : ''),
      );
    } catch (e) {
      setReadMsg((e as Error).message);
    }
  }

  const name = (id: string) => team.data?.find((p) => p.id === id)?.full_name ?? 'Former member';
  const u = usage.data;

  return (
    <Screen nested>
      <Label style={{ marginLeft: Spacing.one }}>Business profile</Label>
      <Card style={{ gap: Spacing.three }}>
        <Body muted size={14}>
          The Brain reads this page before every answer. Keep it true and short: products and prices, who buys, how a sale moves,
          targets and rules of thumb. Lines that say “not set yet” are gaps worth filling.
        </Body>
        <TextInput
          accessibilityLabel="What the Brain knows about A P Technologies"
          value={text}
          onChangeText={(t) => { setText(t); setSaved(false); }}
          multiline
          autoCorrect={false}
          style={{
            minHeight: 420,
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: 14,
            padding: 14,
            textAlignVertical: 'top',
            backgroundColor: c.background,
            color: c.text,
            fontFamily: FontFamily.sans,
            fontSize: 15,
            lineHeight: 22,
          }}
        />
        <Body muted size={12}>
          {text.length.toLocaleString('en-IN')} characters · last saved{' '}
          {new Date(updatedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
        </Body>
        <ErrorText>{msg}</ErrorText>
        {saved ? <Notice>Saved. The next question uses it.</Notice> : null}
        <Button label="Save profile" onPress={submit} busy={save.isPending} disabled={text === initial} />
      </Card>

      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Lead reads</Label>
      <Card style={{ gap: Spacing.two }}>
        <Body muted size={14}>
          The Brain reads each open lead (details, calls, quotes) and writes a short read: how hot it is, the next step and the risk. Leads
          already read are skipped unless something changed.
        </Body>
        {readMsg ? <Notice>{readMsg}</Notice> : null}
        <Button label="Read all leads" variant="secondary" onPress={readAll} busy={analyse.isPending} />
      </Card>

      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Usage this month</Label>
      {usage.isLoading ? <Loading /> : null}
      {u ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          <Row first>
            <Body style={{ flex: 1 }}>Questions</Body>
            <Body weight="medium">{u.questions}</Body>
          </Row>
          <Row>
            <Body style={{ flex: 1 }}>Daily briefs</Body>
            <Body weight="medium">{u.briefs}</Body>
          </Row>
          <Row>
            <Body style={{ flex: 1 }}>Lead read runs</Body>
            <Body weight="medium">{u.reads}</Body>
          </Row>
          {u.failed ? (
            <Row>
              <Body style={{ flex: 1 }}>Failed</Body>
              <Body weight="medium">{u.failed}</Body>
            </Row>
          ) : null}
          <Row>
            <Body weight="semibold" style={{ flex: 1 }}>Claude cost</Body>
            <Body weight="semibold">{formatUsd(u.costUsd)}</Body>
          </Row>
          {u.byPerson.map((p) => (
            <Row key={p.userId}>
              <View style={{ flex: 1 }}>
                <Body size={14}>{name(p.userId)}</Body>
              </View>
              <Body muted size={14}>{p.count} · {formatUsd(p.costUsd)}</Body>
            </Row>
          ))}
        </Card>
      ) : null}
      <Body muted size={12} style={{ marginHorizontal: Spacing.one }}>
        Cost is worked out from Anthropic’s list prices and may differ slightly from your bill at console.anthropic.com.
      </Body>
    </Screen>
  );
}
