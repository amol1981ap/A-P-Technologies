// Checks for the careers-page apply form.

/** 10-digit Indian mobile, accepting +91 / 91 / 0 in front and spaces or dashes. */
export function cleanPhone(raw: unknown): string | null {
  const d = (typeof raw === 'string' ? raw : '').replace(/\D/g, '').replace(/^(91|0)(?=[6-9]\d{9}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function cleanEmail(v: unknown): string | null {
  const e = clip(v, 160).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : null;
}

/** Whole number in a range, or null. */
export function int(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v.replace(/[,\s]/g, '')) : NaN;
  if (!Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= min && r <= max ? r : null;
}

/** The ?src= on a shared job link, mapped to a candidate source. Unknown → website. */
export function sourceFrom(raw: unknown): string {
  const s = clip(raw, 30).toLowerCase();
  const map: Record<string, string> = {
    naukri: 'naukri', indeed: 'indeed', apna: 'apna', whatsapp: 'whatsapp', wa: 'whatsapp',
    instagram: 'instagram', ig: 'instagram', facebook: 'facebook', fb: 'facebook',
    linkedin: 'linkedin', referral: 'referral', ref: 'referral',
  };
  return map[s] ?? 'website';
}

const CV_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

/** File extension for an allowed CV type under 5 MB, or null. */
export function cvExt(type: unknown, size: unknown): string | null {
  const ext = typeof type === 'string' ? CV_TYPES[type] : undefined;
  const n = typeof size === 'number' ? size : 0;
  return ext && n > 0 && n <= 5 * 1024 * 1024 ? ext : null;
}

export const isUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
