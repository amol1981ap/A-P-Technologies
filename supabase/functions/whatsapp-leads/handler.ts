// Receives WhatsApp messages sent to the WhatsApp Business number and adds them to the lead inbox.
// Meta (WhatsApp Cloud API) calls this URL for every incoming message.
//
// A first message from a number creates a new lead (source: WhatsApp). Later messages from the same
// number attach to that lead while it is open. Every message is kept in whatsapp_messages.
//
// This file holds the logic; index.ts only starts the server, so the tests can call handleRequest directly.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   WHATSAPP_VERIFY_TOKEN  any phrase you choose; typed again in Meta when connecting the webhook
//   WHATSAPP_APP_SECRET    the Meta app's App secret, to check each delivery really comes from Meta
//   WHATSAPP_TOKEN         optional; access token, only needed for the auto-reply
// The auto-reply text lives in Company settings (whatsapp_auto_reply). Empty = no auto-reply.
import { adminClient } from '../_shared/common.ts';
import { scoreLead } from '../_shared/scoring.ts';
import { last10, readEnquiry } from '../_shared/whatsapp-text.ts';

const GRAPH = 'https://graph.facebook.com/v21.0';
const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '') || null;

type Msg = {
  id: string;
  from: string;
  timestamp?: string;
  type: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
  image?: { caption?: string };
  video?: { caption?: string };
  document?: { caption?: string; filename?: string };
  location?: { name?: string; address?: string; latitude?: number; longitude?: number };
  referral?: { headline?: string; body?: string; source_url?: string; source_type?: string };
};
type Value = {
  messaging_product?: string;
  metadata?: { display_phone_number?: string; phone_number_id?: string };
  contacts?: { profile?: { name?: string }; wa_id?: string }[];
  messages?: Msg[];
};

async function validSignature(raw: string, header: string | null) {
  const secret = Deno.env.get('WHATSAPP_APP_SECRET');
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

/** What the customer said, as text, whatever kind of message it was. */
function bodyOf(m: Msg): string {
  switch (m.type) {
    case 'text': return m.text?.body ?? '';
    case 'button': return m.button?.text ?? '';
    case 'interactive': return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? '';
    case 'image': return m.image?.caption ? `[Photo] ${m.image.caption}` : '[Photo]';
    case 'video': return m.video?.caption ? `[Video] ${m.video.caption}` : '[Video]';
    case 'document': return `[Document${m.document?.filename ? `: ${m.document.filename}` : ''}]${m.document?.caption ? ` ${m.document.caption}` : ''}`;
    case 'audio': return '[Voice note]';
    case 'location': return `[Location] ${[m.location?.name, m.location?.address].filter(Boolean).join(', ') || `${m.location?.latitude}, ${m.location?.longitude}`}`;
    default: return `[${m.type}]`;
  }
}

/** Store Indian numbers as 10 digits, like every other lead; others keep the country code. */
function leadPhone(waId: string) {
  const d = waId.replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : `+${d}`;
}

type Admin = ReturnType<typeof adminClient>;

async function autoReply(admin: Admin, send: typeof fetch, phoneNumberId: string | undefined, to: string, leadId: string) {
  const token = Deno.env.get('WHATSAPP_TOKEN');
  if (!token || !phoneNumberId) return;
  const { data: co } = await admin.from('company_settings').select('whatsapp_auto_reply').eq('id', 1).single();
  const text = co?.whatsapp_auto_reply?.trim();
  if (!text) return;
  const res = await send(`${GRAPH}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
  });
  if (!res.ok) {
    console.error(`Auto-reply failed: ${res.status}`);
    return;
  }
  const sent = await res.json().catch(() => null);
  const id = sent?.messages?.[0]?.id;
  if (id) await admin.from('whatsapp_messages').insert({ id, lead_id: leadId, from_phone: to, to_number: null, kind: 'text', body: text, direction: 'out' });
}

async function handle(value: Value, admin: Admin, send: typeof fetch) {
  const names = new Map((value.contacts ?? []).map((c) => [c.wa_id ?? '', c.profile?.name ?? '']));
  const ourNumber = value.metadata?.display_phone_number ?? null;

  for (const m of value.messages ?? []) {
    if (!m?.id || !m.from) continue;

    // Meta repeats deliveries; a message seen before is skipped.
    const { data: seen } = await admin.from('whatsapp_messages').select('id').eq('id', m.id).maybeSingle();
    if (seen) continue;

    const body = bodyOf(m).slice(0, 4000);
    const profileName = clip(names.get(m.from), 120);
    const phone = leadPhone(m.from);
    const key = last10(m.from);
    const headline = clip(m.referral?.headline, 160);
    const receivedAt = m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : new Date().toISOString();

    // An open lead with this number gets the message; otherwise it is a new enquiry.
    let leadId: string | null = null;
    if (key) {
      const { data: open } = await admin.from('leads').select('id')
        .ilike('phone', `%${key}`).not('status', 'in', '(won,lost)')
        .order('created_at', { ascending: false }).limit(1);
      leadId = open?.[0]?.id ?? null;
    }

    let isNew = false;
    if (!leadId) {
      const read = readEnquiry(body);
      const lead = {
        contact_name: profileName || 'WhatsApp enquiry',
        phone,
        buyer_role: read.buyer_role,
        project_type: read.project_type,
        location: read.location,
        quantity_note: read.quantity_note,
        notes: [`WhatsApp message${ourNumber ? ` to ${ourNumber}` : ''}:`, body, headline ? `From ad: ${headline}` : ''].filter(Boolean).join('\n').slice(0, 1000),
        source: 'whatsapp' as const,
        campaign: clip(m.referral?.headline ?? (m.referral ? 'Click-to-WhatsApp ad' : null), 80),
      };
      const { data: made, error } = await admin.from('leads').insert({ ...lead, score: scoreLead(lead) }).select('id').single();
      if (error || !made) throw new Error(`Could not save lead: ${error?.message}`);
      leadId = made.id;
      isNew = true;
    }

    const { error: msgErr } = await admin.from('whatsapp_messages').insert({
      id: m.id, lead_id: leadId, from_phone: m.from, from_name: profileName, to_number: ourNumber,
      kind: m.type, body, ad_headline: headline, received_at: receivedAt,
    });
    // A duplicate key means a parallel delivery already stored it; anything else is a real failure.
    if (msgErr && msgErr.code !== '23505') throw new Error(`Could not save message: ${msgErr.message}`);

    if (isNew) await autoReply(admin, send, value.metadata?.phone_number_id, m.from, leadId!).catch((e) => console.error(String(e)));
  }
}

/** Answers one request from Meta. `admin` and `send` are swapped for fakes in the tests. */
export async function handleRequest(req: Request, admin: () => Admin = adminClient, send: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url);

  // Meta checks the URL once when you connect it.
  if (req.method === 'GET') {
    const expected = Deno.env.get('WHATSAPP_VERIFY_TOKEN');
    const ok = !!expected && url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === expected;
    return ok ? new Response(url.searchParams.get('hub.challenge') ?? '', { status: 200 }) : new Response('Forbidden', { status: 403 });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get('x-hub-signature-256')))) return new Response('Bad signature', { status: 401 });

  let payload: { object?: string; entry?: { changes?: { field?: string; value?: Value }[] }[] };
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (payload.object !== 'whatsapp_business_account') return new Response('ok', { status: 200 });

  // Delivery receipts ("statuses") carry no messages and are ignored.
  const values = (payload.entry ?? []).flatMap((e) => e.changes ?? []).filter((c) => c.field === 'messages' && c.value?.messages?.length).map((c) => c.value!);
  try {
    for (const v of values) await handle(v, admin(), send);
  } catch (e) {
    console.error(String(e));
    return new Response('Error', { status: 500 }); // Meta will retry
  }
  return new Response('ok', { status: 200 });
}
