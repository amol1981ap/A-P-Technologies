import { createElement } from 'react';

import { sealHtml } from '@/lib/hiring/seal';

/** Shows a stored HTML page in a sealed frame: its scripts run, but it cannot reach the app or the network. */
export function HtmlFrame({ html, title }: { html: string; title: string }) {
  return createElement('iframe', {
    title,
    srcDoc: sealHtml(html),
    sandbox: 'allow-scripts',
    referrerPolicy: 'no-referrer',
    style: { width: '100%', height: '100%', border: 0, background: '#fff', borderRadius: 12 },
  });
}
