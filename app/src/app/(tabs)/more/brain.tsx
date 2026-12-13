import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, Text, TextInput, View } from 'react-native';

import { BrainText } from '@/components/brain';
import { Body, Button, Card, ErrorText, Label, TextLink } from '@/components/ui';
import { BottomTabInset, FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import {
  askBrain,
  brainBrief,
  type BrainAnswer,
  type BrainProposal,
  type BrainTurn,
  formatUsd,
  SUGGESTED,
  useCancelChange,
  useConfirmChange,
} from '@/lib/brain-queries';

type Message =
  | { key: string; role: 'user'; text: string }
  | { key: string; role: 'assistant'; text: string; answer?: BrainAnswer; error?: boolean };

/** Tool names in words, for the small "Looked at" line under an answer. */
const TOOL_WORDS: Record<string, string> = {
  sales_overview: 'sales',
  find_leads: 'leads',
  get_lead: 'a lead',
  find_quotes: 'quotes',
  orders_overview: 'orders',
  find_orders: 'orders',
  factory_overview: 'factory & stock',
  money_overview: 'money',
  unpaid_invoices: 'unpaid invoices',
  marketing_overview: 'marketing',
  team_overview: 'team',
};

let seq = 0;
const nextKey = () => String(++seq);

export default function BrainScreen() {
  const c = useTheme();
  const { role, isOwner } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<'ask' | 'brief' | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  /** The chat so far, as the Brain wants it: only real turns, no errors. */
  function history(): BrainTurn[] {
    return messages.filter((m) => m.role === 'user' || !m.error).map((m) => ({ role: m.role, text: m.text }));
  }

  async function send(kind: 'ask' | 'brief', question?: string) {
    if (busy) return;
    const q = (question ?? draft).trim();
    if (kind === 'ask' && !q) return;
    const past = history();
    setMessages((m) => [...m, { key: nextKey(), role: 'user', text: kind === 'brief' ? 'Today’s brief' : q }]);
    setDraft('');
    setBusy(kind);
    try {
      const answer = kind === 'brief' ? await brainBrief() : await askBrain(q, past);
      setMessages((m) => [...m, { key: nextKey(), role: 'assistant', text: answer.answer, answer }]);
    } catch (e) {
      setMessages((m) => [...m, { key: nextKey(), role: 'assistant', text: (e as Error).message, error: true }]);
    } finally {
      setBusy(null);
    }
  }

  const empty = messages.length === 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: 'Business Brain',
          headerRight: () => (!empty ? <View style={{ marginRight: Spacing.three }}><TextLink label="New chat" onPress={() => setMessages([])} /></View> : null),
        }}
      />
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => { if (!empty) scroll.current?.scrollToEnd({ animated: true }); }}
        contentContainerStyle={{ padding: Spacing.three, paddingBottom: Spacing.four }}>
        <View style={{ width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.three }}>
          {empty ? (
            <>
              <Card style={{ gap: Spacing.two }}>
                <Body weight="semibold" size={17}>Ask anything about the business</Body>
                <Body muted size={14}>
                  The Brain reads live Control Centre data (only what you are allowed to see) and answers in plain words. It can suggest
                  changes like a follow-up date, but nothing changes until you press Confirm.
                </Body>
                <Button label="Today’s brief" onPress={() => send('brief')} busy={busy === 'brief'} />
              </Card>
              {role ? (
                <>
                  <Label style={{ marginLeft: Spacing.one }}>Try asking</Label>
                  <View style={{ gap: Spacing.two }}>
                    {SUGGESTED[role].map((q) => (
                      <Pressable
                        key={q}
                        accessibilityRole="button"
                        onPress={() => send('ask', q)}
                        style={({ pressed }) => ({
                          backgroundColor: c.card,
                          borderRadius: Radius.tile,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          opacity: pressed ? 0.7 : 1,
                        })}>
                        <Body size={14}>{q}</Body>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}
              {isOwner ? <TextLink label="Business profile and usage" onPress={() => router.push('/more/brain-profile')} /> : null}
            </>
          ) : null}

          {messages.map((m) =>
            m.role === 'user' ? (
              <View key={m.key} style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: c.primary, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 }}>
                <Text style={{ fontFamily: FontFamily.sans, fontSize: 15, lineHeight: 21, color: c.onPrimary }}>{m.text}</Text>
              </View>
            ) : m.error ? (
              <ErrorText key={m.key}>{m.text}</ErrorText>
            ) : (
              <Card key={m.key} style={{ gap: 10 }}>
                <BrainText text={m.text} />
                {m.answer?.proposals.map((p) => <ProposalCard key={p.id} proposal={p} />)}
                <AnswerFooter answer={m.answer} showCost={isOwner} />
              </Card>
            ),
          )}

          {busy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.one }}>
              <ActivityIndicator color={c.primary} />
              <Body muted size={14}>{busy === 'brief' ? 'Writing today’s brief…' : 'Reading the data…'}</Body>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.background, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two + (Platform.OS === 'web' ? 0 : BottomTabInset) }}>
        <View style={{ width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-end' }}>
          <TextInput
            accessibilityLabel="Your question"
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask in English, Hindi or Marathi"
            placeholderTextColor={c.textSecondary}
            multiline
            maxLength={4000}
            onSubmitEditing={() => send('ask')}
            blurOnSubmit={false}
            style={{
              flex: 1,
              minHeight: 46,
              maxHeight: 140,
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingTop: 12,
              paddingBottom: 12,
              backgroundColor: c.card,
              color: c.text,
              fontFamily: FontFamily.sans,
              fontSize: 16,
            }}
          />
          <View style={{ width: 88 }}>
            <Button label="Ask" onPress={() => send('ask')} disabled={!draft.trim()} busy={busy === 'ask'} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function AnswerFooter({ answer, showCost }: { answer?: BrainAnswer; showCost: boolean }) {
  if (!answer) return null;
  const looked = [...new Set(answer.tools.map((t) => TOOL_WORDS[t]).filter(Boolean))];
  const parts = [looked.length ? `Looked at ${looked.join(', ')}` : null, showCost ? formatUsd(answer.cost_usd) : null].filter(Boolean);
  return parts.length ? <Body muted size={12}>{parts.join(' · ')}</Body> : null;
}

/** A change the Brain suggested. Runs once, only when the person presses Confirm. */
function ProposalCard({ proposal }: { proposal: BrainProposal }) {
  const c = useTheme();
  const confirm = useConfirmChange();
  const cancel = useCancelChange();
  const [state, setState] = useState<'pending' | 'done' | 'cancelled'>('pending');
  const [msg, setMsg] = useState('');

  async function yes() {
    setMsg('');
    try {
      await confirm.mutateAsync(proposal.id);
      setState('done');
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  async function no() {
    setMsg('');
    try {
      await cancel.mutateAsync(proposal.id);
    } catch {
      // A cancel that fails leaves the change unconfirmed, which expires on its own.
    }
    setState('cancelled');
  }

  return (
    <View style={{ backgroundColor: state === 'done' ? c.primarySoft : c.neutralSoft, borderRadius: Radius.tile, padding: 12, gap: 10 }}>
      <Body size={14} weight="medium">{proposal.summary}</Body>
      {state === 'pending' ? (
        <>
          <ErrorText>{msg}</ErrorText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button label="Confirm" size="small" onPress={yes} busy={confirm.isPending} disabled={cancel.isPending} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Cancel" size="small" variant="secondary" onPress={no} busy={cancel.isPending} disabled={confirm.isPending} />
            </View>
          </View>
        </>
      ) : (
        <Body size={13} style={{ color: state === 'done' ? c.primarySoftText : c.textSecondary }}>
          {state === 'done' ? 'Done.' : 'Cancelled. Nothing was changed.'}
        </Body>
      )}
    </View>
  );
}
