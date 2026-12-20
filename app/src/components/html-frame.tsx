import { WebView } from 'react-native-webview';

import { sealHtml } from '@/lib/hiring/seal';

/** Shows a stored HTML page; its scripts run, but the page cannot reach the network. */
export function HtmlFrame({ html, title }: { html: string; title: string }) {
  return (
    <WebView
      accessibilityLabel={title}
      originWhitelist={['about:blank']}
      source={{ html: sealHtml(html), baseUrl: 'about:blank' }}
      incognito
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith('data:')}
      style={{ flex: 1, borderRadius: 12 }}
    />
  );
}
