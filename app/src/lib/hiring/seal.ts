/**
 * Locks a stored HTML page down before showing it: no network at all (no scripts, data or
 * forms from outside), only its own inline code and styles, plus Google Fonts for looks.
 */
const POLICY = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  'img-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
].join('; ');

export function sealHtml(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`;
  // Drop any outside script tags first (they would be blocked anyway).
  const clean = html.replace(/<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi, '');
  if (/<head[^>]*>/i.test(clean)) return clean.replace(/<head[^>]*>/i, (m) => `${m}${meta}`);
  return `<!doctype html><html><head>${meta}</head><body>${clean}</body></html>`;
}
