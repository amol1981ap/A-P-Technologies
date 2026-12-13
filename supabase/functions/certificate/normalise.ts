/** Codes look like APT-ACD-2026-0042-7AB2 (the last part is hex). Anything else is refused before the database. */
const CODE = /^APT-ACD-\d{4}-\d{4,}-[0-9A-F]{4}$/;

export function normalise(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase().replace(/\s+/g, '').replace(/[–—]/g, '-');
  return CODE.test(code) ? code : null;
}
