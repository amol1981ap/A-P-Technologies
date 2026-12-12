import { NextRequest, NextResponse } from "next/server";
import { INTEREST_LABELS, normalizePhone, validateEnquiry, type EnquiryInput } from "@/lib/enquiry";

/**
 * Receives the website enquiry form and forwards it to the Control Centre lead inbox
 * (the Supabase `public-enquiry` function). The browser never sees the endpoint settings.
 *
 * Server-only environment variables:
 *   ENQUIRY_ENDPOINT_URL  required  e.g. https://<project>.supabase.co/functions/v1/public-enquiry
 *   ENQUIRY_ENDPOINT_KEY  optional  Supabase publishable (anon) key, sent as the `apikey` header
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Best-effort limiter. Serverless instances do not share memory, so this slows casual abuse only.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return recent.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const reply = (body: Record<string, unknown>, status: number) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  // Same-origin only: a browser on another site cannot post here.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) {
    try {
      if (new URL(origin).host !== host) return reply({ error: "Request not allowed." }, 403);
    } catch {
      return reply({ error: "Request not allowed." }, 403);
    }
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (limited(ip)) {
    return reply({ error: "Too many enquiries from this connection. Please call or use WhatsApp." }, 429);
  }

  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  const input: EnquiryInput = {
    name: str(raw.name, 200),
    phone: str(raw.phone, 40),
    email: str(raw.email, 300),
    company: str(raw.company, 300),
    role: str(raw.role, 60),
    interest: str(raw.interest, 60),
    location: str(raw.location, 300),
    qty: str(raw.qty, 300),
    message: str(raw.message, 2000),
    website_url: str(raw.website_url, 200),
    utm_source: str(raw.utm_source, 80),
    utm_campaign: str(raw.utm_campaign, 80),
  };

  // Honeypot: real visitors never fill this. Pretend success so bots learn nothing.
  if (input.website_url) return reply({ ok: true }, 200);

  const problem = validateEnquiry(input);
  if (problem) return reply({ error: problem }, 400);

  const endpoint = process.env.ENQUIRY_ENDPOINT_URL;
  if (!endpoint) {
    console.error("[enquiry] ENQUIRY_ENDPOINT_URL is not set");
    return reply({ error: "Enquiries are temporarily unavailable. Please call or use WhatsApp." }, 503);
  }

  // The CRM has no email column, so the email travels at the start of the notes.
  const message = `Email: ${input.email.trim()}\n${input.message}`.slice(0, 1000);
  const payload = {
    name: input.name,
    phone: normalizePhone(input.phone),
    company: input.company,
    role: input.role,
    project: INTEREST_LABELS[input.interest],
    location: input.location,
    qty: input.qty,
    message,
    website_url: "",
    utm_source: input.utm_source,
    utm_campaign: input.utm_campaign,
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.ENQUIRY_ENDPOINT_KEY ? { apikey: process.env.ENQUIRY_ENDPOINT_KEY } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[enquiry] upstream status", res.status, detail.slice(0, 200));
      if (res.status === 400) return reply({ error: "Please check your phone number and name, then try again." }, 400);
      return reply({ error: "We could not save your enquiry. Please call or use WhatsApp." }, 502);
    }
    return reply({ ok: true }, 200);
  } catch (e) {
    console.error("[enquiry] upstream failure", e instanceof Error ? e.message : e);
    return reply({ error: "We could not reach our enquiry desk. Please call or use WhatsApp." }, 502);
  }
}
