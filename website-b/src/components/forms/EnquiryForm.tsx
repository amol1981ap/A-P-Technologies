"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, AlertCircle, MessageSquare, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  BUYER_ROLES,
  INTEREST_LABELS,
  LIMITS,
  validateEnquiry,
  whatsappLink,
  type EnquiryInput,
} from "@/lib/enquiry";

type Status = "idle" | "sending" | "success" | "error";

const fieldClass =
  "w-full border-b border-brand-border-strong bg-transparent px-0 py-3 text-lg font-medium text-brand-offwhite placeholder:text-brand-gray/40 focus:border-brand-green focus:outline-none transition-colors";
const labelClass =
  "block text-[10px] font-bold font-mono uppercase tracking-widest text-brand-gray mb-3";

const interestOptions: { value: string; label: string }[] = [
  { value: "gfrp-rebars", label: "Division I-A: GFRP Rebars, Mesh, Coils & Bends" },
  { value: "gfrp-profiles", label: "Division I-B: GFRP Profiles (Angles, Channels, Beams, Sheds, Pallets, Scaffolding)" },
  { value: "gfrp-surfaces", label: "Sand-Coated / Custom Surface GFRP Rebars" },
  { value: "fire-resistant-gfrp", label: "Fire-Resistant GFRP Technical Data" },
  { value: "basalt-rebars", label: "Basalt Fibre (BFRP) Rebars" },
  { value: "cfrp-products", label: "Division II-A: CFRP Rebars (Carbon Reinforcement Bars)" },
  { value: "ndt-audit-services", label: "Division II-B: NDT Testing, Structural Audit & Repair Consultancy" },
  { value: "cfrp-strengthening", label: "Division II-B: Turnkey CFRP Structural Strengthening & Execution" },
  { value: "vertical-buildings", label: "Vertical Building GFRP Consultation" },
];

// /contact?product=... links elsewhere on the site preselect the matching division.
const productParam: Record<string, string> = {
  "cfrp-datasheet": "cfrp-products",
  ...Object.fromEntries(Object.keys(INTEREST_LABELS).map((k) => [k, k])),
};

export function EnquiryForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const sending = useRef(false); // blocks a second submit before React re-renders
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string>("");
  const [sentSummary, setSentSummary] = useState<string>("");
  const interestRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("product");
      if (p && productParam[p] && interestRef.current) interestRef.current.value = productParam[p];
    } catch {
      /* ignore */
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending.current) return;

    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    let utm_source = "";
    let utm_campaign = "";
    try {
      utm_source = sessionStorage.getItem("ap_utm_source") ?? "";
      utm_campaign = sessionStorage.getItem("ap_utm_campaign") ?? "";
    } catch {
      /* ignore */
    }
    const input: EnquiryInput = {
      name: get("name"),
      phone: get("phone"),
      email: get("email"),
      company: get("company"),
      role: get("role"),
      interest: get("interest"),
      location: get("city"),
      qty: get("qty"),
      message: get("message"),
      website_url: get("website_url"),
      utm_source,
      utm_campaign,
    };

    const problem = validateEnquiry(input);
    if (problem) {
      setError(problem);
      setStatus("error");
      return;
    }

    sending.current = true;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "We could not send your enquiry. Please call or use WhatsApp.");
        setStatus("error");
        return;
      }
      setSentSummary(
        [
          "Hello AP Technologies, I just sent an enquiry from your website.",
          `Name: ${input.name}`,
          `Interest: ${INTEREST_LABELS[input.interest]}`,
          input.location ? `Location: ${input.location}` : "",
          input.qty ? `Quantity: ${input.qty}` : "",
        ]
          .filter(Boolean)
          .join("\n")
      );
      formRef.current?.reset();
      setStatus("success");
    } catch {
      setError("We could not reach the server. Check your connection, or call or use WhatsApp.");
      setStatus("error");
    } finally {
      sending.current = false;
    }
  };

  const isSending = status === "sending";
  const waNumber = siteConfig.contact.whatsapp;
  const telHref = `tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`;

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-8" aria-busy={isSending}>
      {/* Honeypot: hidden from people, filled by bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden opacity-0">
        <label htmlFor="website_url">Leave this field empty</label>
        <input type="text" id="website_url" name="website_url" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label htmlFor="name" className={labelClass}>Full Name *</label>
          <input required type="text" id="name" name="name" maxLength={LIMITS.name} autoComplete="name" className={fieldClass} placeholder="Your Name" />
        </div>
        <div>
          <label htmlFor="company" className={labelClass}>Organization / Consultancy</label>
          <input type="text" id="company" name="company" maxLength={LIMITS.company} autoComplete="organization" className={fieldClass} placeholder="Company or Structural Firm" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label htmlFor="phone" className={labelClass}>Phone / WhatsApp *</label>
          <input required type="tel" id="phone" name="phone" inputMode="tel" autoComplete="tel" className={fieldClass} placeholder="+91 98765 43210" />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>Email *</label>
          <input required type="email" id="email" name="email" autoComplete="email" className={fieldClass} placeholder="name@company.com" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label htmlFor="role" className={labelClass}>I am a</label>
          <select id="role" name="role" defaultValue="" className={`${fieldClass} text-base appearance-none cursor-pointer`}>
            <option value="" className="bg-brand-steel">Select (optional)</option>
            {BUYER_ROLES.map((r) => (
              <option key={r} value={r} className="bg-brand-steel">{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="city" className={labelClass}>Project Location</label>
          <input type="text" id="city" name="city" maxLength={LIMITS.location} autoComplete="address-level2" className={fieldClass} placeholder="City, State" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label htmlFor="interest" className={labelClass}>Product / Engineering Division *</label>
          <select
            required
            id="interest"
            name="interest"
            ref={interestRef}
            defaultValue=""
            className={`${fieldClass} text-base appearance-none cursor-pointer`}
          >
            <option value="" className="bg-brand-steel">Select division / product</option>
            {interestOptions.map((o) => (
              <option key={o.value} value={o.value} className="bg-brand-steel">{o.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="qty" className={labelClass}>Approximate Quantity</label>
          <input type="text" id="qty" name="qty" maxLength={LIMITS.qty} className={fieldClass} placeholder="e.g. 20 tonnes steel equivalent, or 5,000 m of 12 mm" />
        </div>
      </div>

      <div>
        <label htmlFor="message" className={labelClass}>Project Details & Bar / Structural Requirements *</label>
        <textarea
          required
          id="message"
          name="message"
          rows={3}
          maxLength={LIMITS.message}
          className={`${fieldClass} resize-none`}
          placeholder="Describe structure type, diameters/quantities, or strengthening scope..."
        ></textarea>
      </div>

      <div className="pt-4">
        <button
          type="submit"
          disabled={isSending}
          className="group inline-flex items-center justify-center bg-brand-offwhite px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-green disabled:opacity-70 disabled:hover:bg-brand-offwhite disabled:cursor-wait cursor-pointer w-full md:w-auto"
        >
          {isSending ? "Sending..." : "Submit Engineering Enquiry"}
          {!isSending && <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />}
        </button>
      </div>

      <div aria-live="polite" role="status">
        {status === "success" && (
          <div className="mt-6 p-4 bg-brand-green/10 border border-brand-green">
            <div className="flex items-start">
              <CheckCircle2 className="h-5 w-5 text-brand-green mr-3 shrink-0 mt-0.5" />
              <div>
                <p className="text-brand-green font-medium text-sm">
                  Thank you. Your enquiry has reached the AP Technologies team and we will contact you shortly.
                </p>
                <a
                  href={whatsappLink(waNumber, sentSummary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
                >
                  <MessageSquare className="h-4 w-4" />
                  Continue on WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}
        {status === "error" && (
          <div role="alert" className="mt-6 p-4 bg-brand-amber/10 border border-brand-amber">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-brand-amber mr-3 shrink-0 mt-0.5" />
              <div>
                <p className="text-brand-amber font-medium text-sm">{error}</p>
                <div className="mt-3 flex flex-wrap gap-5">
                  <a
                    href={whatsappLink(waNumber, "Hello AP Technologies, I have a project enquiry.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:text-brand-green transition-colors"
                  >
                    <MessageSquare className="h-4 w-4" />
                    WhatsApp
                  </a>
                  <a href={telHref} className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:text-brand-green transition-colors">
                    <Phone className="h-4 w-4" />
                    {siteConfig.contact.phone}
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
