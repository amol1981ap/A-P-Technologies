/**
 * The joining pack: offer letter, appointment letter, NDA, joining form and document checklist,
 * printed with the company details from Control Centre. The joining form is printed blank on
 * purpose: Aadhaar, PAN and bank details are filled on paper and never stored in the app.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatDate } from '../calc';
import type { CompanySettings, HiringOffer } from '../database.types';
import { namedFile, printHtmlOnWeb } from '../quote-pdf';

export type LetterKind = 'offer' | 'appointment' | 'nda' | 'joining' | 'checklist';

export const LETTER_LABEL: Record<LetterKind, string> = {
  offer: 'Offer letter',
  appointment: 'Appointment letter',
  nda: 'Confidentiality agreement (NDA)',
  joining: 'Joining form (filled on paper)',
  checklist: 'Documents to bring on day 1',
};

export const LETTER_ORDER: LetterKind[] = ['offer', 'appointment', 'nda', 'joining', 'checklist'];

const esc = (s: string | null | undefined) =>
  (s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** 18000 → "Eighteen thousand" (Indian numbering, for the salary in words). */
export function rupeesInWords(n: number): string {
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const two = (x: number) => (x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? `-${ones[x % 10]}` : ''}`);
  const three = (x: number) => [x >= 100 ? `${ones[Math.floor(x / 100)]} hundred` : '', x % 100 ? two(x % 100) : ''].filter(Boolean).join(' ');
  if (!Number.isFinite(n) || n <= 0) return 'zero';
  n = Math.floor(n);
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  const rest = n % 1e3;
  if (crore) parts.push(`${two(crore)} crore`);
  if (lakh) parts.push(`${two(lakh)} lakh`);
  if (thousand) parts.push(`${two(thousand)} thousand`);
  if (rest) parts.push(three(rest));
  const s = parts.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type LetterInput = {
  company: CompanySettings;
  offer: HiringOffer;
  candidate: { name: string; phone: string; email: string | null; city: string | null };
  date?: string;
};

function head(c: CompanySettings, title: string, ref: string, date: string) {
  const contact = [c.phone ? `Phone ${esc(c.phone)}` : '', c.email ? esc(c.email) : ''].filter(Boolean).join(' · ');
  return `<div class="top">
    <div><div class="co">${esc(c.name)}</div>
      ${c.office_address ? `<div class="muted">Office: ${esc(c.office_address)}</div>` : ''}
      ${c.works_address ? `<div class="muted">Works: ${esc(c.works_address)}</div>` : ''}
      ${c.gstin || contact ? `<div class="muted">${[c.gstin ? `GSTIN ${esc(c.gstin)}` : '', contact].filter(Boolean).join(' · ')}</div>` : ''}</div>
    <div class="right"><div class="doc">${esc(title)}</div><div class="muted">Ref ${esc(ref)}</div><div class="muted">${esc(date)}</div></div>
  </div>`;
}

function sign(c: CompanySettings, o: HiringOffer, who: string, place = true) {
  return `<div class="signs">
    <div><div class="line"></div><strong>For ${esc(c.name)}</strong><br>${esc(o.signatory_name || 'Authorised signatory')}${o.signatory_title ? `, ${esc(o.signatory_title)}` : ''}</div>
    <div><div class="line"></div><strong>${esc(who)}</strong><br>Date:${place ? '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Place:' : ''}</div>
  </div>`;
}

const terms = (rows: [string, string][]) =>
  `<table class="terms">${rows.filter(([, v]) => v).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join('')}</table>`;

function offerLetter({ company: c, offer: o, candidate: p }: LetterInput, date: string) {
  const first = p.name.split(/\s+/)[0];
  const pay = `${inr(o.monthly_salary)} per month (${rupeesInWords(o.monthly_salary)} rupees only)`;
  return `<section>${head(c, 'OFFER LETTER', o.ref_no, date)}
  <p><strong>To</strong><br>${esc(p.name)}${o.candidate_address ? `<br>${esc(o.candidate_address)}` : p.city ? `<br>${esc(p.city)}` : ''}<br>Mobile ${esc(p.phone)}${p.email ? ` · ${esc(p.email)}` : ''}</p>
  <p class="subject">Subject: Offer of employment as ${esc(o.designation)}</p>
  <p>Dear ${esc(first)},</p>
  <p>Thank you for the time you gave us during our interviews. We are glad to offer you the position of <strong>${esc(o.designation)}</strong> at ${esc(c.name)}, on the terms below.</p>
  ${terms([
    ['Designation', esc(o.designation)],
    ['Department', esc(o.department)],
    ['Reports to', esc(o.reports_to)],
    ['Place of work', esc(o.location)],
    ['Working days', esc(o.working_days)],
    ['Working hours', esc(o.working_hours)],
    ['Monthly salary', pay],
    ['Annual CTC', `${inr(o.monthly_salary * 12)}`],
    ['Incentive', esc(o.incentive)],
    ['Date of joining', formatDate(o.joining_date)],
    ['Probation', o.probation_days ? `${o.probation_days} days from the date of joining` : 'None'],
    ['Notice period', `${o.notice_days} days after confirmation`],
  ])}
  <p>This offer depends on the documents in the enclosed checklist, a satisfactory check of your references and past employment, and your signing the appointment letter and the confidentiality agreement on joining.</p>
  <p>Please sign below and return a copy to us${o.accept_by ? ` by <strong>${formatDate(o.accept_by)}</strong>` : ''} to accept this offer. If we do not hear from you by then, the offer will lapse.</p>
  <p>We look forward to working with you.</p>
  ${sign(c, o, 'Accepted by ' + p.name)}
  </section>`;
}

function appointmentLetter({ company: c, offer: o, candidate: p }: LetterInput, date: string) {
  const first = p.name.split(/\s+/)[0];
  const duties = o.duties.filter((d) => d.trim());
  let n = 0;
  const clause = (title: string, body: string) => `<h3>${++n}. ${esc(title)}</h3>${body}`;
  return `<section>${head(c, 'APPOINTMENT LETTER', o.ref_no, date)}
  <p><strong>To</strong><br>${esc(p.name)}${o.candidate_address ? `<br>${esc(o.candidate_address)}` : ''}</p>
  <p class="subject">Subject: Appointment as ${esc(o.designation)}</p>
  <p>Dear ${esc(first)},</p>
  <p>Further to your acceptance of our offer, we are pleased to appoint you as <strong>${esc(o.designation)}</strong> at ${esc(c.name)} on the following terms and conditions.</p>
  ${clause('Appointment', `<p>Your appointment takes effect from <strong>${formatDate(o.joining_date)}</strong>.${o.reports_to ? ` You will report to ${esc(o.reports_to)}, or to anyone the management names from time to time.` : ''}</p>`)}
  ${clause('Salary', `<p>You will be paid ${inr(o.monthly_salary)} per month (${rupeesInWords(o.monthly_salary)} rupees only), an annual CTC of ${inr(o.monthly_salary * 12)}, by bank transfer by the 7th of the following month, after deductions required by law.${o.incentive ? ` Incentive: ${esc(o.incentive)}. Incentive is paid only on the terms the company announces in writing and may be revised.` : ''}</p>`)}
  ${clause('Place and hours of work', `<p>${o.location ? `Your place of work is ${esc(o.location)}. ` : ''}${o.working_days ? `Working days: ${esc(o.working_days)}. ` : ''}${o.working_hours ? `Working hours: ${esc(o.working_hours)}. ` : ''}The work may need site, dealer or customer visits and, on some days, longer hours; these will be balanced with lighter days where possible.</p>`)}
  ${duties.length ? clause('Your responsibilities', `<ul>${duties.map((d) => `<li>${esc(d)}</li>`).join('')}</ul><p>The company may add to or change these duties to suit the needs of the business.</p>`) : ''}
  ${clause('Daily reporting and records', `<p>You will keep your work up to date in Control Centre (calls, leads, tasks and your day report) every working day. Records must be true and complete.</p>`)}
  ${o.probation_days ? clause('Probation', `<p>You will be on probation for ${o.probation_days} days from your date of joining. During probation either side may end the employment with ${o.probation_notice_days} days' written notice or pay in lieu. On satisfactory completion you will be confirmed in writing.</p>`) : ''}
  ${clause('Notice period', `<p>After confirmation, either side may end the employment with ${o.notice_days} days' written notice or salary in lieu of notice. The company may waive the notice period.</p>`)}
  ${clause('Leave and holidays', `<p>Leave and holidays are as per company policy and the law that applies to the company.</p>`)}
  ${clause('Confidentiality', `<p>You are bound by the confidentiality agreement signed with this letter, during your employment and after it ends.</p>`)}
  ${clause('Conduct', `<p>You will act honestly and carefully, follow safety rules at the works and on site, and look after company property. Dishonesty, misuse of company money or material, or serious misconduct may lead to dismissal without notice.</p>`)}
  ${clause('Company property', `<p>On leaving, you will return all company property, documents, data, phones and logins in your care.</p>`)}
  ${clause('Governing law', `<p>This appointment is governed by the laws of India. Courts at Panvel, Raigad, Maharashtra will have jurisdiction.</p>`)}
  <p>Please sign the copy of this letter to confirm your acceptance.</p>
  ${sign(c, o, 'Accepted by ' + p.name)}
  </section>`;
}

function nda({ company: c, offer: o, candidate: p }: LetterInput, date: string) {
  return `<section>${head(c, 'CONFIDENTIALITY AGREEMENT', o.ref_no, date)}
  <p>This agreement is made on ____________ between <strong>${esc(c.name)}</strong>${c.office_address ? `, ${esc(c.office_address)}` : ''} ("the Company") and <strong>${esc(p.name)}</strong>${o.candidate_address ? `, residing at ${esc(o.candidate_address)}` : ''} ("the Employee"), who joins as ${esc(o.designation)}.</p>
  <h3>1. What is confidential</h3>
  <p>All information the Employee learns through the work that is not public, including:</p>
  <ul>
    <li>customer, dealer, contractor and lead lists, contact details, enquiries, quotations and orders;</li>
    <li>prices, costs, margins, discounts and payment terms;</li>
    <li>product formulations, resin systems, recipes, process settings, machine designs and test results;</li>
    <li>supplier names, purchase prices and terms;</li>
    <li>business plans, accounts and the data held in Control Centre;</li>
    <li>information about other employees, including pay.</li>
  </ul>
  <h3>2. What the Employee agrees to</h3>
  <ul>
    <li>keep confidential information secret and use it only to do the job;</li>
    <li>not copy it, send it to a personal phone, email or cloud account, or share it with anyone outside the Company without written permission;</li>
    <li>not post about customers, prices, the works or the products on social media or WhatsApp groups without permission;</li>
    <li>tell the Company at once if information may have leaked;</li>
    <li>return or delete all company information and logins when leaving.</li>
  </ul>
  <h3>3. Work created for the Company</h3>
  <p>Designs, documents, process improvements, photos and other work the Employee creates in the course of the job belong to the Company.</p>
  <h3>4. Customers and colleagues</h3>
  <p>For one year after leaving, the Employee will not use the Company's confidential information to take its customers or dealers, and will not persuade its employees to leave.</p>
  <h3>5. How long it lasts</h3>
  <p>This agreement applies during employment and for two years after it ends; trade secrets such as formulations and process settings stay confidential for as long as they remain secret.</p>
  <h3>6. Breach</h3>
  <p>A breach may cause the Company serious harm. The Company may seek an injunction, damages and any other remedy allowed by law. The laws of India apply, and courts at Panvel, Raigad, Maharashtra have jurisdiction.</p>
  ${sign(c, o, 'Employee: ' + p.name)}
  </section>`;
}

function joiningForm({ company: c, offer: o, candidate: p }: LetterInput, date: string) {
  const rows = (items: string[]) => items.map((k) => `<tr><th>${esc(k)}</th><td></td></tr>`).join('');
  return `<section>${head(c, 'JOINING FORM', o.ref_no, date)}
  <p class="muted">Please fill this form by hand in capital letters and hand it over on your first day with self-attested copies of the documents asked for. These details are kept on paper in the office file.</p>
  <p><strong>${esc(p.name)}</strong> · ${esc(o.designation)} · joining ${formatDate(o.joining_date)}</p>
  <h3>A. Personal details</h3>
  <table class="fill">${rows(['Full name (as on Aadhaar)', 'Date of birth', 'Mobile / WhatsApp', 'Personal email', 'Current address', 'Permanent address (if different)', 'Highest qualification, year, institute'])}</table>
  <h3>B. Identity</h3>
  <table class="fill">${rows(['Aadhaar number', 'PAN', 'Driving licence number (if any)', 'Two-wheeler registration (if used for work)'])}</table>
  <h3>C. Bank account for salary</h3>
  <table class="fill">${rows(['Account holder name', 'Bank and branch', 'Account number', 'IFSC'])}</table>
  <h3>D. Emergency contact</h3>
  <table class="fill">${rows(['Name and relation', 'Mobile'])}</table>
  <h3>E. Previous employer (for reference check)</h3>
  <table class="fill">${rows(['Company', 'Manager name and mobile', 'Last drawn salary'])}</table>
  <p>I declare that the details above are true. I understand that false information may lead to my employment being ended, and I allow the Company to verify them.</p>
  <div class="signs"><div><div class="line"></div><strong>Employee signature</strong><br>Date:</div><div><div class="line"></div><strong>Checked by</strong><br>Date:</div></div>
  </section>`;
}

function checklist({ company: c, offer: o, candidate: p }: LetterInput, date: string) {
  const items = [
    ['Aadhaar card', 'self-attested copy, front and back'],
    ['PAN card', 'self-attested copy'],
    ['Education certificates', '10th, 12th / ITI / diploma / degree, self-attested copies'],
    ['Bank passbook or cancelled cheque', 'showing name, account number and IFSC'],
    ['Two passport-size photos', 'recent, colour'],
    ['Driving licence', 'if your work needs a two-wheeler'],
    ['Relieving or experience letter', 'from your last employer, if any'],
    ['Last three salary slips', 'if you were employed'],
    ['Latest CV', ''],
  ];
  const sign_ = [
    ['Offer letter', 'signed copy (if not returned already)'],
    ['Appointment letter', 'signed copy'],
    ['Confidentiality agreement', 'signed copy'],
    ['Joining form', 'filled and signed'],
  ];
  const list = (xs: string[][]) => xs.map(([a, b]) => `<li><span class="box"></span><strong>${esc(a)}</strong>${b ? ` — ${esc(b)}` : ''}</li>`).join('');
  return `<section>${head(c, 'DAY 1 CHECKLIST', o.ref_no, date)}
  <p><strong>${esc(p.name)}</strong> · ${esc(o.designation)} · joining ${formatDate(o.joining_date)}${o.location ? ` · ${esc(o.location)}` : ''}</p>
  <h3>Bring these documents</h3><ul class="check">${list(items)}</ul>
  <h3>Sign and hand over</h3><ul class="check">${list(sign_)}</ul>
  <h3>On your first day</h3>
  <ul><li>Your Control Centre login and password are given to you; change the password on first sign-in.</li>
  <li>Your training path in the Academy starts the same day.</li>
  <li>Your first-week plan appears in Control Centre under Tasks.</li></ul>
  </section>`;
}

const BUILD: Record<LetterKind, (i: LetterInput, date: string) => string> = {
  offer: offerLetter,
  appointment: appointmentLetter,
  nda,
  joining: joiningForm,
  checklist,
};

export function lettersHtml(input: LetterInput, kinds: LetterKind[] = LETTER_ORDER) {
  const date = formatDate(input.date ?? new Date().toISOString().slice(0, 10));
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  *{box-sizing:border-box} body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1E242B;margin:0;font-size:12.5px;line-height:1.55}
  section{padding:36px 40px;page-break-after:always} section:last-child{page-break-after:auto}
  .top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #1F5C46;padding-bottom:12px;margin-bottom:18px}
  .co{font-size:20px;font-weight:700} .doc{font-size:15px;font-weight:700;letter-spacing:.04em;color:#1F5C46}
  .muted{color:#5B636B;font-size:11px} .right{text-align:right;white-space:nowrap}
  .subject{font-weight:700;margin:14px 0}
  h3{font-size:13px;margin:16px 0 4px;color:#1F5C46} ul{margin:4px 0 8px 18px;padding:0} li{margin:2px 0}
  table{width:100%;border-collapse:collapse;margin:10px 0}
  .terms th{width:34%;text-align:left;font-weight:600;color:#5B636B;padding:6px 8px 6px 0;border-bottom:1px solid #EFEDE8;vertical-align:top}
  .terms td{padding:6px 0;border-bottom:1px solid #EFEDE8}
  .fill th{width:40%;text-align:left;font-weight:500;padding:9px 8px;border:1px solid #D9D4CB;background:#FAF8F4}
  .fill td{border:1px solid #D9D4CB;height:30px}
  .check{list-style:none;margin-left:0} .check li{display:flex;gap:8px;align-items:flex-start;margin:6px 0}
  .box{display:inline-block;width:12px;height:12px;border:1.5px solid #1E242B;border-radius:2px;margin-top:3px;flex:none}
  .signs{display:flex;justify-content:space-between;gap:40px;margin-top:40px} .signs>div{flex:1}
  .line{border-bottom:1px solid #1E242B;height:42px;margin-bottom:6px}
</style></head><body>${kinds.map((k) => BUILD[k](input, date)).join('')}</body></html>`;
}

/** Share sheet with the PDF on phones; print dialog (save as PDF) in the browser. */
export async function shareLettersPdf(html: string, fileName: string) {
  if (Platform.OS === 'web') {
    await printHtmlOnWeb(html, fileName);
    return;
  }
  const printed = await Print.printToFileAsync({ html, width: 595, height: 842 });
  const uri = namedFile(printed.uri, `${fileName}.pdf`);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: fileName });
  } else {
    await Print.printAsync({ uri });
  }
}
