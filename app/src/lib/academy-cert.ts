/**
 * Academy certificate as a printable page (A4 landscape) and the link that checks its code
 * on the company website.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatDate } from './calc';
import type { AcademyCertificate, CompanySettings } from './database.types';
import { namedFile, printHtmlOnWeb } from './quote-pdf';

export const VERIFY_PAGE = 'https://ap-technologies-henna.vercel.app/verify.html';

export function verifyUrl(code: string) {
  return `${VERIFY_PAGE}?code=${encodeURIComponent(code)}`;
}

const esc = (s: string | null | undefined) =>
  (s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const BADGE_COLOURS = {
  silver: { bg: '#D9DDE0', ink: '#4A5258', label: 'Silver' },
  gold: { bg: '#F1D58A', ink: '#6E5310', label: 'Gold' },
  diamond: { bg: '#BFE3F0', ink: '#1E5A6E', label: 'Diamond' },
} as const;

export function certificateHtml(cert: AcademyCertificate, company: Pick<CompanySettings, 'name' | 'city'> | null) {
  const badge = cert.badge ? BADGE_COLOURS[cert.badge] : null;
  const what = cert.kind === 'path' ? 'has completed the training path' : 'has completed the module';
  const sub = cert.kind === 'module' ? `<div class="sub">part of the ${esc(cert.path_title)}</div>` : '';
  const company_name = company?.name || 'A P Technologies';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  @page { size: A4 landscape; margin: 0 }
  * { box-sizing: border-box }
  body { margin: 0; font-family: Georgia, "Times New Roman", serif; color: #1E242B; background: #fff }
  .page { width: 297mm; height: 210mm; padding: 14mm; }
  .frame { height: 100%; border: 2px solid #1F5C46; border-radius: 6mm; padding: 14mm 18mm; position: relative;
           background: linear-gradient(180deg, #FBF9F5 0%, #F6F2EC 100%); display: flex; flex-direction: column; }
  .frame:before { content: ""; position: absolute; inset: 3mm; border: 0.6px solid #9CCBB8; border-radius: 4.5mm; pointer-events: none }
  .top { display: flex; justify-content: space-between; align-items: flex-start; font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif }
  .co { font-size: 13pt; font-weight: 700; color: #1F5C46 } .co small { display: block; font-weight: 400; color: #5B636B; font-size: 9pt; margin-top: 1mm }
  .academy { font-size: 9pt; letter-spacing: .3em; text-transform: uppercase; color: #5B636B; text-align: right }
  .middle { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center }
  .kicker { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 10pt; letter-spacing: .35em; text-transform: uppercase; color: #1F5C46 }
  h1 { font-size: 34pt; margin: 4mm 0 6mm; font-weight: 600 }
  .name { font-size: 30pt; border-bottom: 1px solid #C9C2B6; padding: 0 12mm 2mm; margin-bottom: 4mm }
  .what { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 11pt; color: #5B636B }
  .title { font-size: 20pt; margin-top: 3mm; color: #1F5C46 }
  .sub { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 10pt; color: #5B636B; margin-top: 1mm }
  .score { margin-top: 6mm; display: flex; gap: 4mm; align-items: center; font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 11pt }
  .badge { border-radius: 999px; padding: 1.5mm 5mm; font-weight: 700 }
  .bottom { display: flex; justify-content: space-between; align-items: flex-end; font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 9pt; color: #5B636B }
  .sign { text-align: center; min-width: 60mm } .sign .line { border-top: 1px solid #1E242B; margin-bottom: 1.5mm; padding-top: 1.5mm; color: #1E242B; font-size: 11pt; font-family: Georgia, serif }
  .code { font-family: "Courier New", monospace; color: #1E242B; font-size: 10.5pt; font-weight: 700 }
  .withdrawn { position: absolute; top: 45%; left: 0; right: 0; text-align: center; font-size: 46pt; color: rgba(164,83,45,.35); transform: rotate(-12deg); font-family: Arial, sans-serif; font-weight: 800 }
</style></head><body><div class="page"><div class="frame">
  <div class="top">
    <div class="co">${esc(company_name)}${company?.city ? `<small>${esc(company.city)}</small>` : ''}</div>
    <div class="academy">Academy</div>
  </div>
  <div class="middle">
    <div class="kicker">Certificate of completion</div>
    <h1>This certifies that</h1>
    <div class="name">${esc(cert.person_name)}</div>
    <div class="what">${what}</div>
    <div class="title">${esc(cert.title)}</div>
    ${sub}
    ${cert.score != null || badge ? `<div class="score">${cert.score != null ? `<span>Score <strong>${cert.score} / 100</strong></span>` : ''}${badge ? `<span class="badge" style="background:${badge.bg};color:${badge.ink}">◆ ${badge.label}</span>` : ''}</div>` : ''}
  </div>
  <div class="bottom">
    <div>Issued ${formatDate(cert.issued_at.slice(0, 10))}<br>Certificate <span class="code">${esc(cert.code)}</span><br>Check it at ${esc(VERIFY_PAGE.replace('https://', ''))}</div>
    <div class="sign"><div class="line">${esc(cert.signed_by || company_name)}</div>For ${esc(company_name)}</div>
  </div>
  ${cert.revoked_at ? '<div class="withdrawn">WITHDRAWN</div>' : ''}
</div></div></body></html>`;
}

/** Share sheet with the PDF on phones; print dialog (save as PDF) in the browser. */
export async function shareCertificatePdf(html: string, code: string) {
  if (Platform.OS === 'web') {
    await printHtmlOnWeb(html, `Certificate-${code}`);
    return;
  }
  const printed = await Print.printToFileAsync({ html, width: 842, height: 595 });
  const uri = namedFile(printed.uri, `Certificate-${code}.pdf`);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Certificate ${code}` });
  } else {
    await Print.printAsync({ uri });
  }
}
