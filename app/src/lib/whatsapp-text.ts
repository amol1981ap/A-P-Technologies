/**
 * Reads a WhatsApp enquiry and picks out what a lead needs: name, phone, place, project, buyer type
 * and quantity. Plain rules, no AI, so it is free and instant. The Analyst can still read the lead later.
 * Keep in sync with supabase/functions/_shared/whatsapp-text.ts.
 */

export type ReadEnquiry = {
  contact_name: string | null;
  phone: string | null;
  location: string | null;
  project_type: string | null;
  buyer_role: string | null;
  quantity_note: string | null;
};

const PLACES = [
  'Navi Mumbai', 'Mumbai', 'Thane', 'Panvel', 'Kharghar', 'Taloja', 'Uran', 'Raigad', 'Alibag', 'Pen', 'Khopoli',
  'Kalyan', 'Dombivli', 'Bhiwandi', 'Vasai', 'Virar', 'Palghar', 'Pune', 'Pimpri', 'Chakan', 'Lonavala',
  'Nashik', 'Nagpur', 'Aurangabad', 'Sambhajinagar', 'Kolhapur', 'Ichalkaranji', 'Sangli', 'Satara', 'Karad',
  'Solapur', 'Ratnagiri', 'Sindhudurg', 'Ahmednagar', 'Latur', 'Nanded', 'Jalgaon', 'Amravati', 'Akola',
  'Goa', 'Belgaum', 'Belagavi', 'Hubli', 'Bengaluru', 'Bangalore', 'Hyderabad', 'Ahmedabad', 'Surat',
  'Vadodara', 'Indore', 'Bhopal', 'Chennai', 'Delhi', 'Gujarat', 'Karnataka', 'Telangana',
];

const PROJECTS: [RegExp, string][] = [
  [/\b(highway|nhai|road|flyover|bridge|expressway|msrdc)\b/i, 'Highway / NHAI'],
  [/\b(drain|drainage|nala|nallah|culvert)\b/i, 'Drainage'],
  [/\b(sewage|stp|etp|sewer|septic)\b/i, 'Sewage / STP'],
  [/\b(coastal|marine|jetty|port|sea ?wall|harbour|creek)\b/i, 'Coastal'],
  [/\b(floor|flooring|pcc|slab on grade|industrial floor)\b/i, 'Industrial flooring'],
  [/\b(building|bungalow|house|villa|residential|commercial|apartment|slab|column|footing|compound wall|boundary wall)\b/i, 'Building'],
];

const ROLES: [RegExp, string][] = [
  [/\b(contractor|contractors|contracting)\b/i, 'Contractor'],
  [/\b(builder|builders|developer|developers|construction company)\b/i, 'Developer / Builder'],
  [/\b(consultant|architect|structural engineer|pmc)\b/i, 'Consultant'],
  [/\b(pwd|government|govt|municipal|corporation|zilla parishad|cidco|midc)\b/i, 'Government'],
  [/\b(dealer|distributor|trader|reseller|stockist)\b/i, 'Dealer'],
];

const QTY = /(\d+(?:[.,]\d+)?)\s*(mt|metric tons?|tons?|tonnes?|kgs?|kilo|rmt|running ?met(?:er|re)s?|rm|met(?:er|re)s?|mtrs?|m|nos|pcs|pieces|bars|bundles?)\b/gi;
const SIZE = /\b(\d{1,2})\s*(?:mm|m\.m\.)\b/gi;
const PHONE = /(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})\b/;

/** "[01/01/27, 10:30 am] Ramesh Patil: need rebar" or "Ramesh Patil: need rebar" when several messages are shared. */
const SENDER = /^\s*(?:\[[^\]]{4,30}\]\s*)?([A-Za-z][A-Za-z .'-]{1,40}):\s/m;

export function readEnquiry(raw: string): ReadEnquiry {
  const text = (raw ?? '').slice(0, 4000);

  const phoneMatch = text.match(PHONE);
  const phone = phoneMatch ? phoneMatch[1].replace(/\D/g, '') : null;

  const lower = text.toLowerCase();
  const place = PLACES.find((p) => new RegExp(`\\b${p.toLowerCase().replace(/ /g, '\\s+')}\\b`).test(lower)) ?? null;

  const project = PROJECTS.find(([re]) => re.test(text))?.[1] ?? null;
  const role = ROLES.find(([re]) => re.test(text))?.[1] ?? null;

  const sizes = [...new Set([...text.matchAll(SIZE)].map((m) => Number(m[1])).filter((n) => n >= 4 && n <= 40))];
  const qtys = [...text.matchAll(QTY)]
    .map((m) => `${m[1]} ${m[2].toLowerCase()}`)
    // "10 m" right after "mm" sizes or phone digits is noise; keep the first three readings.
    .filter((q) => !/^\d{6,}/.test(q))
    .slice(0, 3);
  const quantity = [sizes.length ? `${sizes.map((s) => `${s} mm`).join(', ')}` : '', ...qtys].filter(Boolean).join(' · ') || null;

  const sender = text.match(SENDER)?.[1]?.trim() ?? null;

  return {
    contact_name: sender && sender.length >= 2 ? sender.slice(0, 120) : null,
    phone,
    location: place,
    project_type: project,
    buyer_role: role,
    quantity_note: quantity ? quantity.slice(0, 200) : null,
  };
}

/** Last 10 digits of an Indian number, for matching the same person across formats. */
export function last10(phone: string | null | undefined) {
  const d = (phone ?? '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(-10) : null;
}
