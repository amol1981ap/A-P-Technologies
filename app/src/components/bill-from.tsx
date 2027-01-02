import { View } from 'react-native';

import { Body, Card, Chip, Segmented } from '@/components/ui';
import { formatInr } from '@/lib/calc';
import type { CompanyId, CompanySettings } from '@/lib/database.types';
import { companyLabel, suggestCompany } from '@/lib/queries';

/** Which business bills this quote or order: suggested by size, changeable until invoiced. */
export function BillFrom({
  companies,
  value,
  total,
  onChange,
  editable,
}: {
  companies: CompanySettings[];
  value: CompanyId;
  total: number;
  onChange: (id: CompanyId) => void;
  editable: boolean;
}) {
  const main = companies.find((c) => c.id === 1);
  const chosen = companies.find((c) => c.id === value);
  if (companies.length < 2 || !chosen) return null;
  const limit = main?.small_order_limit ?? 500000;
  const suggested = total > 0 ? suggestCompany(total, limit) : null;
  const other = suggested != null && suggested !== value;

  return (
    <Card style={{ gap: 10 }}>
      {editable ? (
        <Segmented
          label="Bill from"
          options={companies.map((c) => ({ value: String(c.id) as '1' | '2', label: c.short_name || companyLabel(c) }))}
          value={String(value) as '1' | '2'}
          onChange={(v) => onChange(Number(v) as CompanyId)}
        />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Body muted size={13}>Bill from</Body>
          <Chip tone="calm">{companyLabel(chosen)}</Chip>
        </View>
      )}
      <Body muted size={12}>
        {chosen.name}{chosen.gstin ? ` · GSTIN ${chosen.gstin}` : ' · GSTIN missing'}
      </Body>
      {suggested != null ? (
        other ? (
          <Body size={13} style={{ color: '#8A4321' }}>
            {total <= limit
              ? `This order is ${formatInr(total)}, within ${formatInr(limit)}. Your rule says bill it from ${companyLabel(companies.find((c) => c.id === 2))}.`
              : `This order is ${formatInr(total)}, above ${formatInr(limit)}. Your rule says bill it from ${companyLabel(main)}.`}
          </Body>
        ) : (
          <Body muted size={12}>Matches your rule: up to {formatInr(limit)} from Mangaon, above it from Panvel.</Body>
        )
      ) : null}
    </Card>
  );
}
