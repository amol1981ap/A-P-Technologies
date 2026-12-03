// Receives Meta (Facebook / Instagram) Instant Form leads and adds them to the lead inbox.
// Meta calls this URL when someone submits a lead form on one of your ads.
// Secrets (Supabase > Edge Functions > Secrets): META_VERIFY_TOKEN, META_APP_SECRET, META_PAGE_TOKEN.
import { adminClient } from '../_shared/common.ts';
import { scoreLead } from '../_shared/scoring.ts';

const GRAPH = 'https://graph.facebook.com/v21.0';
const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '') || null;

async function validSignature(raw: string, header: string | null) {
  const secret = Deno.env.get('META_APP_SECRET');
  if (!secret || !header?.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
  const given = header.slice(7);
  if (given.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

/** Finds a form answer by field name, e.g. full_name, phone_number, city. */
function pick(fields: Record<string, string>, ...names: string[]) {
  for (const n of names) {
    const k = Object.keys(fields).find((f) => f.toLowerCase() === n);
    if (k && fields[k]) return fields[k];
  }
  return null;
}

async function saveLead(leadgenId: string) {
  const token = Deno.env.get('META_PAGE_TOKEN');
  if (!token) throw new Error('META_PAGE_TOKEN is not set');
  const res = await fetch(`${GRAPH}/${encodeURIComponent(leadgenId)}?fields=field_data,created_time,ad_name,campaign_name,form_id,platform&access_token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(`Meta lead fetch failed: ${res.status}`);
  const d = await res.json();

  const fields: Record<string, string> = {};
  for (const f of d.field_data ?? []) fields[f.name] = Array.isArray(f.values) ? f.values.join(', ') : '';

  const name = clip(pick(fields, 'full_name', 'name') ?? [pick(fields, 'first_name'), pick(fields, 'last_name')].filter(Boolean).join(' '), 120);
  const phone = clip(pick(fields, 'phone_number', 'phone', 'mobile'), 20)?.replace(/[^\d+]/g, '') ?? null;
  const known = ['full_name', 'name', 'first_name', 'last_name', 'phone_number', 'phone', 'mobile', 'company_name', 'city', 'email'];
  const extra = Object.entries(fields).filter(([k]) => !known.includes(k.toLowerCase())).map(([k, v]) => `${k}: ${v}`);
  const email = pick(fields, 'email');

  const notes = ['Meta Instant Form lead', d.ad_name ? `Ad: ${d.ad_name}` : '', email ? `Email: ${email}` : '', ...extra, `Meta lead ID: ${leadgenId}`]
    .filter(Boolean).join('\n').slice(0, 1000);

  const lead = {
    contact_name: name || 'Meta lead',
    company: clip(pick(fields, 'company_name'), 160),
    phone,
    location: clip(pick(fields, 'city'), 120),
    notes,
    source: d.platform === 'ig' ? ('instagram' as const) : ('facebook' as const),
    campaign: clip(d.campaign_name, 80),
  };

  const admin = adminClient();
  // Meta retries deliveries; the lead ID in the notes makes a repeat harmless.
  const { data: dup } = await admin.from('leads').select('id').ilike('notes', `%Meta lead ID: ${leadgenId}%`).limit(1);
  if (dup && dup.length > 0) return;
  const { error } = await admin.from('leads').insert({ ...lead, score: scoreLead(lead) });
  if (error) throw new Error(`Could not save lead: ${error.message}`);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Meta checks the URL once when you connect it.
  if (req.method === 'GET') {
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === Deno.env.get('META_VERIFY_TOKEN') && !!Deno.env.get('META_VERIFY_TOKEN');
    return ok ? new Response(url.searchParams.get('hub.challenge') ?? '', { status: 200 }) : new Response('Forbidden', { status: 403 });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get('x-hub-signature-256')))) return new Response('Bad signature', { status: 401 });

  let body: { entry?: { changes?: { field?: string; value?: { leadgen_id?: string } }[] }[] };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  const ids = (body.entry ?? []).flatMap((e) => e.changes ?? []).filter((c) => c.field === 'leadgen' && c.value?.leadgen_id).map((c) => c.value!.leadgen_id!);
  try {
    for (const id of ids) await saveLead(id);
  } catch (e) {
    console.error(String(e));
    return new Response('Error', { status: 500 }); // Meta will retry
  }
  return new Response('ok', { status: 200 });
});
