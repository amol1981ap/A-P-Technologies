import { Platform, useWindowDimensions } from 'react-native';

import { Segmented } from '@/components/ui';
import { SIDEBAR_MIN_WIDTH } from '@/constants/nav';
import { useBusiness } from '@/lib/business';
import type { CompanyId } from '@/lib/database.types';
import { useCompanies } from '@/lib/queries';

/**
 * The one business switch: Both, Panvel (A P Technovation) or Mangaon (A P Technologies).
 * The choice is remembered and applies on every page that lists orders, quotes, invoices or stock.
 * Pass `single` where a page needs one GSTIN (the GST sheet): "Both" is then not offered.
 */
export function BusinessSwitch({ label = 'Business', single = false, names }: { label?: string; single?: boolean; names?: Record<CompanyId, string> }) {
  const { view, setView } = useBusiness();
  const companies = useCompanies().data;
  // On a computer the sidebar carries the switch; pages only show it when they need one GSTIN.
  const width = useWindowDimensions().width;
  const sidebar = Platform.OS === 'web' && width >= SIDEBAR_MIN_WIDTH;
  if (!companies || companies.length < 2 || (sidebar && !single)) return null;
  const name = (id: CompanyId) => names?.[id] ?? companies.find((c) => c.id === id)?.short_name ?? (id === 1 ? 'Panvel' : 'Mangaon');
  const options = [
    ...(single ? [] : [{ value: 'all' as const, label: 'Both' }]),
    { value: '1' as const, label: name(1) },
    { value: '2' as const, label: name(2) },
  ];
  const current = view === 'all' ? (single ? '1' : 'all') : (String(view) as '1' | '2');
  return <Segmented label={label} options={options} value={current} onChange={(v) => setView(v === 'all' ? 'all' : (Number(v) as CompanyId))} />;
}
