/**
 * One certificate (?id=ID): how it looks, a PDF to share or print, and the code anyone can
 * check on the company website. The owner can withdraw it with a reason.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { BadgePill } from '@/components/academy/badge';
import { Body, Button, Card, ErrorText, Field, Label, Loading, Notice, Screen, TextLink } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { certificateHtml, shareCertificatePdf, verifyUrl } from '@/lib/academy-cert';
import { useCertificate, useRevokeCertificate } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/calc';
import { useCompany } from '@/lib/queries';

export default function CertificateScreen() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOwner } = useAuth();
  const q = useCertificate(id);
  const company = useCompany();
  const revoke = useRevokeCertificate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');

  if (q.isLoading) return <Screen nested><Loading /></Screen>;
  if (q.error || !q.data) return <Screen nested><ErrorText>{q.error ? (q.error as Error).message : 'Certificate not found.'}</ErrorText></Screen>;
  const ct = q.data;
  const companyName = company.data?.name || 'A P Technologies';

  const pdf = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareCertificatePdf(certificateHtml(ct, company.data ?? null), ct.code);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen nested>
      <Stack.Screen options={{ title: 'Certificate' }} />

      <View style={{ borderRadius: Radius.card, borderWidth: 2, borderColor: c.primary, backgroundColor: c.card, padding: Spacing.four, gap: 10, alignItems: 'center' }}>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Body weight="semibold" style={{ color: c.primaryText }}>{companyName}</Body>
          <Body muted size={12}>ACADEMY</Body>
        </View>
        <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 12, letterSpacing: 3, color: c.primaryText, marginTop: Spacing.three }}>
          CERTIFICATE OF COMPLETION
        </Text>
        <Body muted>This certifies that</Body>
        <Text style={{ fontFamily: FontFamily.serif, fontSize: 30, lineHeight: 36, color: c.text, textAlign: 'center' }}>{ct.person_name}</Text>
        <Body muted>{ct.kind === 'path' ? 'has completed the training path' : 'has completed the module'}</Body>
        <Text style={{ fontFamily: FontFamily.serif, fontSize: 22, lineHeight: 28, color: c.primaryText, textAlign: 'center' }}>{ct.title}</Text>
        {ct.kind === 'module' ? <Body muted size={13}>{`part of the ${ct.path_title}`}</Body> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
          {ct.score != null ? <Body weight="semibold">{`Score ${ct.score} / 100`}</Body> : null}
          {ct.badge ? <BadgePill badge={ct.badge} /> : null}
        </View>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: Spacing.four, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Body muted size={12}>Issued</Body>
            <Body size={14}>{formatDate(ct.issued_at)}</Body>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Body size={14} style={{ borderTopWidth: 1, borderTopColor: c.text, paddingTop: 4, paddingHorizontal: 12 }}>{ct.signed_by || companyName}</Body>
            <Body muted size={12}>{`For ${companyName}`}</Body>
          </View>
        </View>
        <Text style={{ alignSelf: 'stretch', textAlign: 'center', fontFamily: 'Courier', fontWeight: '700', fontSize: 13, color: c.text, marginTop: 4 }} selectable>{ct.code}</Text>
      </View>

      {ct.revoked_at ? (
        <ErrorText>{`Withdrawn on ${formatDate(ct.revoked_at)}${ct.revoked_reason ? `: ${ct.revoked_reason}` : ''}. The website shows it as withdrawn.`}</ErrorText>
      ) : null}

      <Button label={busy ? 'Making the PDF…' : 'Download or share PDF'} busy={busy} onPress={pdf} />
      {error ? <ErrorText>{error}</ErrorText> : null}

      <Card style={{ gap: 6 }}>
        <Label>Anyone can check it</Label>
        <Body>
          A customer or a future employer can enter the code on the company website. It shows the name, what was completed, the score and the date.
        </Body>
        <TextLink label="Open the check page" onPress={() => Linking.openURL(verifyUrl(ct.code))} />
      </Card>

      {isOwner && !ct.revoked_at ? (
        asking ? (
          <Card style={{ gap: 10 }}>
            <Body weight="semibold">Withdraw this certificate?</Body>
            <Body muted size={13}>The website will say it was withdrawn. The points stay in the history.</Body>
            <Field label="Reason" value={reason} onChangeText={setReason} placeholder="e.g. Test taken by someone else" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Withdraw"
                  variant="urgent"
                  disabled={reason.trim().length < 2}
                  busy={revoke.isPending}
                  onPress={() => revoke.mutate({ id: ct.id, reason: reason.trim() }, { onSuccess: () => setAsking(false) })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Keep it" variant="secondary" onPress={() => setAsking(false)} />
              </View>
            </View>
            {revoke.error ? <ErrorText>{(revoke.error as Error).message}</ErrorText> : null}
          </Card>
        ) : (
          <TextLink label="Withdraw this certificate" onPress={() => setAsking(true)} />
        )
      ) : null}
      {revoke.isSuccess ? <Notice>Certificate withdrawn.</Notice> : null}
    </Screen>
  );
}
