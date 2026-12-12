/**
 * Shared enquiry rules, used by the form (browser) and the /api/enquiry route (server).
 * Keep the field names in sync with the Supabase `public-enquiry` function.
 */

export const BUYER_ROLES = [
  "Contractor",
  "Developer / Builder",
  "Consultant / Engineer",
  "Government department",
  "Dealer",
  "Other",
] as const;

/** Short labels sent to the CRM as the lead's project type (the CRM keeps 80 characters). */
export const INTEREST_LABELS: Record<string, string> = {
  "gfrp-rebars": "GFRP Rebars, Mesh, Coils & Bends",
  "gfrp-profiles": "GFRP Profiles",
  "gfrp-surfaces": "Sand-Coated / Custom Surface GFRP Rebars",
  "fire-resistant-gfrp": "Fire-Resistant GFRP",
  "basalt-rebars": "Basalt Fibre (BFRP) Rebars",
  "cfrp-products": "CFRP Rebars",
  "ndt-audit-services": "NDT Testing, Structural Audit & Repair Consultancy",
  "cfrp-strengthening": "Turnkey CFRP Structural Strengthening",
  "vertical-buildings": "Vertical Building GFRP Consultation",
};

export const LIMITS = { name: 120, company: 160, location: 120, qty: 200, message: 800 } as const;

export type EnquiryInput = {
  name: string;
  phone: string;
  email: string;
  company: string;
  role: string;
  interest: string;
  location: string;
  qty: string;
  message: string;
  website_url: string; // honeypot, must stay empty
  utm_source: string;
  utm_campaign: string;
};

export function phoneDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** Indian numbers become 10 digits ("+91 98765 43210" and "09876543210" both give 9876543210) so duplicate detection matches. */
export function normalizePhone(raw: string): string {
  const d = phoneDigits(raw);
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  return d;
}

/** 10 to 13 digits covers "9876543210", "+91 98765 43210" and "09876543210". */
export function isValidPhone(raw: string): boolean {
  if (!/^[\d\s+()-]+$/.test(raw.trim())) return false;
  const d = phoneDigits(raw);
  return d.length >= 10 && d.length <= 13;
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim()) && raw.length <= 254;
}

/** Returns the first problem as a message safe to show a visitor, or null when the input is fine. */
export function validateEnquiry(i: EnquiryInput): string | null {
  if (!i.name.trim()) return "Please enter your name.";
  if (i.name.length > LIMITS.name) return "Name is too long.";
  if (!isValidPhone(i.phone)) return "Enter a valid phone number with at least 10 digits.";
  if (!isValidEmail(i.email)) return "Enter a valid email address.";
  if (!INTEREST_LABELS[i.interest]) return "Please choose a product or division.";
  if (i.role && !(BUYER_ROLES as readonly string[]).includes(i.role)) return "Please choose who you are.";
  if (!i.message.trim()) return "Please describe your project requirement.";
  if (i.message.length > LIMITS.message) return `Message is too long (maximum ${LIMITS.message} characters).`;
  if (i.company.length > LIMITS.company || i.location.length > LIMITS.location || i.qty.length > LIMITS.qty) {
    return "One of the fields is too long.";
  }
  return null;
}

export function whatsappLink(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
