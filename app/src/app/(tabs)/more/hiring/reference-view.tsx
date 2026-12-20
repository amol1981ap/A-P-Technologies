import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { HtmlFrame } from '@/components/html-frame';
import { Body, ErrorText, Loading } from '@/components/ui';
import { useReferenceText } from '@/lib/hiring/queries';

export default function ReferenceViewScreen() {
  return (
    <HiringGate title="Reference" ownerOnly>
      <Viewer />
    </HiringGate>
  );
}

function Viewer() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const doc = useReferenceText(name);
  const title = (name ?? '').split('/').pop()?.replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) ?? 'Reference';
  return (
    <View style={{ flex: 1, padding: 12, gap: 8 }}>
      <Stack.Screen options={{ title }} />
      <Body muted size={12}>Read-only copy from the kit. Buttons that save data do nothing here.</Body>
      {doc.isLoading ? <Loading /> : null}
      <ErrorText>{doc.error?.message}</ErrorText>
      {doc.data ? (
        /\.html?$/i.test(name ?? '') ? (
          <HtmlFrame html={doc.data} title={title} />
        ) : (
          <HtmlFrame html={`<pre style="white-space:pre-wrap;font:14px/1.5 system-ui;padding:16px">${doc.data.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]!)}</pre>`} title={title} />
        )
      ) : null}
    </View>
  );
}
