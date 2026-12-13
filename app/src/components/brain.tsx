/**
 * Business Brain pieces used outside the chat screen: the answer text renderer, the "Ask"
 * shortcut on Today, and the AI read card on a lead.
 */
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Text, View } from 'react-native';

import { Body, Button, Card, Chip, ErrorText, Label } from '@/components/ui';
import { FontFamily, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { HEAT_LABEL, RISK_LABEL, useAnalyseLeads, useLeadRead } from '@/lib/brain-queries';

/** Inline **bold** inside one line of an answer. */
function Inline({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <Text style={{ fontFamily: FontFamily.sans, fontSize: 15, lineHeight: 22, color }}>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ fontFamily: FontFamily.sansSemiBold }}>{p.slice(2, -2)}</Text>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </Text>
  );
}

/**
 * The Brain writes short plain text with the odd bullet, numbered step and **bold** word.
 * This shows exactly that much formatting and nothing more.
 */
export function BrainText({ text }: { text: string }) {
  const c = useTheme();
  const lines = text.replace(/\r/g, '').split('\n');
  return (
    <View style={{ gap: 6 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return null;
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        const heading = line.match(/^#{1,4}\s+(.*)$/);
        if (bullet || numbered) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 2 }}>
              <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 15, lineHeight: 22, color: c.primaryText, minWidth: 14 }}>
                {numbered ? `${numbered[1]}.` : '•'}
              </Text>
              <View style={{ flex: 1 }}>
                <Inline text={numbered ? numbered[2] : bullet![1]} color={c.text} />
              </View>
            </View>
          );
        }
        return <Inline key={i} text={heading ? `**${heading[1]}**` : line} color={c.text} />;
      })}
    </View>
  );
}

/** Small "Ask" button for the Today header. */
export function AskBrainButton() {
  return <Button label="Ask Brain" size="small" variant="secondary" onPress={() => router.push('/more/brain')} />;
}

function daysWord(n: number) {
  if (n <= 0) return 'today';
  if (n === 1) return 'tomorrow';
  return `in ${n} days`;
}

/** The Analyst's read of one lead, with a button to read it (again). Owner and sales. */
export function LeadReadCard({ leadId }: { leadId: string }) {
  const c = useTheme();
  const read = useLeadRead(leadId);
  const analyse = useAnalyseLeads();
  const [msg, setMsg] = useState('');

  async function run() {
    setMsg('');
    try {
      const r = await analyse.mutateAsync([leadId]);
      if (r.failed) setMsg('Could not read this lead just now. Try again in a minute.');
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const r = read.data;
  return (
    <>
      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>AI read</Label>
      <Card style={{ gap: 10 }}>
        {r ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <Chip tone={r.heat === 'hot' ? 'calm' : 'neutral'}>{HEAT_LABEL[r.heat]}</Chip>
              <Chip tone={r.risk === 'high' ? 'attention' : 'neutral'}>{RISK_LABEL[r.risk]}</Chip>
            </View>
            <Body>{r.summary}</Body>
            <Body size={14} weight="medium" style={{ color: c.primaryText }}>
              Next: {r.next_step} · {daysWord(r.next_step_in_days)}
            </Body>
            {r.buying_signals.length ? <Body size={13} muted>Buying signals: {r.buying_signals.join(', ')}</Body> : null}
            {r.objections.length ? <Body size={13} muted>Objections: {r.objections.join(', ')}</Body> : null}
            <Body size={12} muted>
              Read {new Date(r.read_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
            </Body>
          </>
        ) : (
          <Body muted size={14}>
            {read.isLoading ? 'Loading…' : 'The Brain reads this lead’s details, calls and quotes and suggests the next step.'}
          </Body>
        )}
        <ErrorText>{msg}</ErrorText>
        <Button label={r ? 'Read again' : 'Read this lead'} size="small" variant="secondary" onPress={run} busy={analyse.isPending} />
      </Card>
    </>
  );
}
