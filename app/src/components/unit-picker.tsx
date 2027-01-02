import { Segmented } from '@/components/ui';
import type { CompanyId } from '@/lib/database.types';
import { useCompanies } from '@/lib/queries';

/** Works units: 1 = Khanav (A P Technovation), 2 = Mangaon (A P Technologies). */
export const UNIT_NAME: Record<CompanyId, string> = { 1: 'Khanav', 2: 'Mangaon' };

export function UnitPicker({ value, onChange, label = 'Unit' }: { value: CompanyId; onChange: (u: CompanyId) => void; label?: string }) {
  const companies = useCompanies().data;
  if (companies && companies.length < 2) return null;
  return (
    <Segmented
      label={label}
      options={([1, 2] as CompanyId[]).map((u) => ({ value: String(u) as '1' | '2', label: UNIT_NAME[u] }))}
      value={String(value) as '1' | '2'}
      onChange={(v) => onChange(Number(v) as CompanyId)}
    />
  );
}
