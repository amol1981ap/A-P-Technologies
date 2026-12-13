// Public check of an Academy certificate code, used by the website's verify page.
// Answers only for an exact code, and only with what the certificate itself shows.
import { adminClient, corsHeaders, json } from '../_shared/common.ts';
import { normalise } from './normalise.ts';


Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }
  const code = normalise(body.code);
  if (!code) return json({ found: false, reason: 'format' });

  const { data, error } = await adminClient()
    .from('academy_certificates')
    .select('code, kind, person_name, title, path_title, signed_by, score, badge, issued_at, revoked_at')
    .eq('code', code)
    .maybeSingle();
  if (error) return json({ error: 'Could not check right now. Please try again.' }, 500);
  if (!data) return json({ found: false });
  return json({
    found: true,
    valid: !data.revoked_at,
    code: data.code,
    kind: data.kind,
    name: data.person_name,
    title: data.title,
    path: data.path_title,
    signed_by: data.signed_by,
    score: data.score,
    badge: data.badge,
    issued_at: data.issued_at,
    withdrawn_at: data.revoked_at,
  });
});
