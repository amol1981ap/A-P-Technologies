// Offline checks for the WhatsApp webhook: no Meta, no database. Run from supabase/functions:
//   deno test --allow-env whatsapp-leads/handler_test.ts
// Supabase is replaced by a tiny in-memory fake that understands only the calls the handler makes.
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { handleRequest } from './handler.ts';
import { readEnquiry } from '../_shared/whatsapp-text.ts';

type Row = Record<string, unknown>;

function fakeDb(seed: { leads?: Row[]; company?: Row } = {}) {
  const tables: Record<string, Row[]> = {
    leads: [...(seed.leads ?? [])],
    whatsapp_messages: [],
    company_settings: [{ id: 1, whatsapp_auto_reply: null, ...(seed.company ?? {}) }],
  };
  let n = 0;
  const from = (t: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    let insertRows: Row[] | null = null;
    let order: { col: string; asc: boolean } | null = null;
    let lim = Infinity;
    const run = () => {
      if (insertRows) {
        for (const r of insertRows) {
          if (t === 'whatsapp_messages' && tables[t].some((x) => x.id === r.id)) return { data: null, error: { code: '23505', message: 'duplicate' } };
          tables[t].push({ id: r.id ?? `id-${++n}`, status: 'new', created_at: new Date(Date.now() + n).toISOString(), ...r });
        }
        return { data: tables[t].slice(-insertRows.length), error: null };
      }
      let rows = tables[t].filter((r) => filters.every((f) => f(r)));
      if (order) rows = [...rows].sort((a, b) => String(a[order!.col]).localeCompare(String(b[order!.col])) * (order!.asc ? 1 : -1));
      return { data: rows.slice(0, lim), error: null };
    };
    const q = {
      select: () => q,
      insert: (r: Row | Row[]) => ((insertRows = Array.isArray(r) ? r : [r]), q),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
      ilike: (c: string, p: string) => (filters.push((r) => String(r[c] ?? '').endsWith(p.replace(/^%/, ''))), q),
      not: (c: string, _op: string, list: string) => (filters.push((r) => !list.replace(/[()]/g, '').split(',').includes(String(r[c]))), q),
      order: (c: string, o: { ascending: boolean }) => ((order = { col: c, asc: o.ascending }), q),
      limit: (k: number) => ((lim = k), q),
      single: () => Promise.resolve((({ data, error }) => ({ data: data?.[0] ?? null, error }))(run())),
      maybeSingle: () => Promise.resolve((({ data, error }) => ({ data: data?.[0] ?? null, error }))(run())),
      then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
    };
    return q;
  };
  return { tables, client: { from } as never };
}

const SECRET = 'test-app-secret';
Deno.env.set('WHATSAPP_APP_SECRET', SECRET);
Deno.env.set('WHATSAPP_VERIFY_TOKEN', 'verify-me');

async function sign(raw: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  return 'sha256=' + [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function payload(msgs: Row[], name = 'Suresh Jadhav', from = '919876543210') {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ field: 'messages', value: {
      messaging_product: 'whatsapp',
      metadata: { display_phone_number: '919921854199', phone_number_id: 'PNID' },
      contacts: [{ profile: { name }, wa_id: from }],
      messages: msgs.map((m) => ({ from, timestamp: '1798821307', type: 'text', ...m })),
    } }] }],
  });
}

async function post(raw: string, db: ReturnType<typeof fakeDb>, send: typeof fetch = () => Promise.reject(new Error('no network'))) {
  return handleRequest(new Request('https://x/whatsapp-leads', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': await sign(raw) } }), () => db.client, send);
}

Deno.test('Meta connection check passes only with the right verify token', async () => {
  const ok = await handleRequest(new Request('https://x/?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42'));
  assertEquals([ok.status, await ok.text()], [200, '42']);
  const bad = await handleRequest(new Request('https://x/?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=42'));
  assertEquals(bad.status, 403);
});

Deno.test('a delivery without a valid Meta signature is refused and saves nothing', async () => {
  const db = fakeDb();
  const raw = payload([{ id: 'wamid.1', text: { body: 'hello' } }]);
  const res = await handleRequest(new Request('https://x/', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=deadbeef' } }), () => db.client);
  assertEquals(res.status, 401);
  assertEquals(db.tables.leads.length, 0);
});

Deno.test('a first message makes a WhatsApp lead with what the message says', async () => {
  const db = fakeDb();
  const res = await post(payload([{ id: 'wamid.1', text: { body: 'I am a contractor in Pune, need 12 mm GFRP rebar 2 MT for drainage work' } }]), db);
  assertEquals(res.status, 200);
  assertEquals(db.tables.leads.length, 1);
  const lead = db.tables.leads[0];
  assertEquals(lead.source, 'whatsapp');
  assertEquals(lead.contact_name, 'Suresh Jadhav');
  assertEquals(lead.phone, '9876543210');
  assertEquals(lead.location, 'Pune');
  assertEquals(lead.project_type, 'Drainage');
  assertEquals(lead.buyer_role, 'Contractor');
  assertEquals(lead.quantity_note, '12 mm · 2 mt');
  assertEquals(lead.score, 'hot');
  assertStringIncludes(String(lead.notes), 'need 12 mm GFRP rebar');
  assertEquals(db.tables.whatsapp_messages.length, 1);
  assertEquals(db.tables.whatsapp_messages[0].lead_id, lead.id);
});

Deno.test('Meta sending the same message twice does not make two leads', async () => {
  const db = fakeDb();
  const raw = payload([{ id: 'wamid.1', text: { body: 'Price for 10mm?' } }]);
  await post(raw, db);
  await post(raw, db);
  assertEquals(db.tables.leads.length, 1);
  assertEquals(db.tables.whatsapp_messages.length, 1);
});

Deno.test('a later message from the same number joins the open lead', async () => {
  const db = fakeDb({ leads: [{ id: 'L1', phone: '9876543210', status: 'contacted', contact_name: 'Suresh', created_at: '2026-12-01' }] });
  await post(payload([{ id: 'wamid.2', text: { body: 'Any update on the quote?' } }]), db);
  assertEquals(db.tables.leads.length, 1);
  assertEquals(db.tables.whatsapp_messages[0].lead_id, 'L1');
});

Deno.test('a message after a closed deal starts a fresh lead', async () => {
  const db = fakeDb({ leads: [{ id: 'L1', phone: '9876543210', status: 'won', contact_name: 'Suresh', created_at: '2026-10-01' }] });
  await post(payload([{ id: 'wamid.3', text: { body: 'Need material again for a new site' } }]), db);
  assertEquals(db.tables.leads.length, 2);
  assert(db.tables.whatsapp_messages[0].lead_id !== 'L1');
});

Deno.test('photos, voice notes and ad clicks are kept as readable text', async () => {
  const db = fakeDb();
  await post(payload([
    { id: 'wamid.4', type: 'image', image: { caption: 'site drawing' }, referral: { headline: 'GFRP Rebar – 4x lighter' } },
    { id: 'wamid.5', type: 'audio', audio: {} },
  ]), db);
  assertEquals(db.tables.leads.length, 1);
  assertEquals(db.tables.leads[0].campaign, 'GFRP Rebar – 4x lighter');
  assertEquals(db.tables.whatsapp_messages.map((m) => m.body), ['[Photo] site drawing', '[Voice note]']);
});

Deno.test('the auto-reply goes once, only to a new enquiry, only when switched on', async () => {
  Deno.env.set('WHATSAPP_TOKEN', 'test-token');
  const sent: string[] = [];
  const send = ((_url: string, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)).text.body);
    return Promise.resolve(new Response(JSON.stringify({ messages: [{ id: `wamid.out${sent.length}` }] })));
  }) as typeof fetch;

  const off = fakeDb();
  await post(payload([{ id: 'wamid.6', text: { body: 'hi' } }]), off, send);
  assertEquals(sent.length, 0);

  const on = fakeDb({ company: { whatsapp_auto_reply: 'Thank you, we will call you shortly.' } });
  await post(payload([{ id: 'wamid.7', text: { body: 'hi' } }]), on, send);
  await post(payload([{ id: 'wamid.8', text: { body: 'hello again' } }]), on, send);
  assertEquals(sent, ['Thank you, we will call you shortly.']);
  assertEquals(on.tables.whatsapp_messages.filter((m) => m.direction === 'out').length, 1);
  Deno.env.delete('WHATSAPP_TOKEN');
});

Deno.test('delivery receipts are ignored', async () => {
  const db = fakeDb();
  const raw = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ changes: [{ field: 'messages', value: { statuses: [{ id: 'x', status: 'read' }] } }] }] });
  const res = await post(raw, db);
  assertEquals(res.status, 200);
  assertEquals(db.tables.leads.length, 0);
});

Deno.test('the text reader copes with a forwarded chat and a bare question', () => {
  const r = readEnquiry('[01/01/27, 10:30 am] Ramesh Patil: builder in Navi Mumbai, 500 rmt of 8mm +91 98220 12345');
  assertEquals([r.contact_name, r.location, r.buyer_role, r.phone, r.quantity_note], ['Ramesh Patil', 'Navi Mumbai', 'Developer / Builder', '9822012345', '8 mm · 500 rmt']);
  const q = readEnquiry('Price?');
  assertEquals([q.location, q.quantity_note, q.phone], [null, null, null]);
});
