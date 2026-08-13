import Papa from 'papaparse';
import type { BillingRow } from './types';

const COLUMN_ALIASES: Record<keyof BillingRow, string[]> = {
  date: [
    'date',
    'usage date',
    'usagestartdate',
    'lineitem/usagestartdate',
    'usage start date',
    'bill/billingperiodstartdate',
  ],
  service: [
    'service',
    'product name',
    'product/productname',
    'lineitem/productcode',
    'servicename',
  ],
  usageType: ['usage type', 'usagetype', 'lineitem/usagetype', 'sku'],
  region: ['region', 'availability zone', 'product/region', 'location'],
  resourceId: ['resource id', 'resourceid', 'lineitem/resourceid', 'resource'],
  usageAmount: [
    'usage amount',
    'usageamount',
    'usagequantity',
    'lineitem/usageamount',
    'quantity',
  ],
  cost: [
    'cost',
    'unblended cost',
    'unblendedcost',
    'lineitem/unblendedcost',
    'blendedcost',
    'amount',
    'total cost',
    'cost ($)',
  ],
};

function buildColumnMap(headers: string[]): Partial<Record<keyof BillingRow, string>> {
  const map: Partial<Record<keyof BillingRow, string>> = {};
  const normalized = headers.map((h) => h.trim().toLowerCase());
  for (const key of Object.keys(COLUMN_ALIASES) as (keyof BillingRow)[]) {
    for (const alias of COLUMN_ALIASES[key]) {
      const idx = normalized.indexOf(alias);
      if (idx !== -1) {
        map[key] = headers[idx];
        break;
      }
    }
  }
  return map;
}

function toDate(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export interface ParseOutcome {
  rows: BillingRow[];
  errors: string[];
}

export function parseBillingCsv(text: string): ParseOutcome {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  });
  const errors: string[] = [];
  const headers = result.meta.fields ?? [];
  const map = buildColumnMap(headers);

  if (!map.date || !map.service || !map.cost) {
    const missing = (['date', 'service', 'cost'] as const)
      .filter((k) => !map[k])
      .join(', ');
    return {
      rows: [],
      errors: [
        `Could not find required column(s): ${missing}. Expected headers like "Date", "Service", "Cost" (AWS CUR column names are also supported).`,
      ],
    };
  }

  const rows: BillingRow[] = [];
  for (const raw of result.data) {
    const date = toDate(raw[map.date]);
    const cost = parseFloat(raw[map.cost]);
    if (!date || isNaN(cost)) continue;
    rows.push({
      date,
      service: raw[map.service]?.trim() || 'Unknown',
      usageType: map.usageType ? raw[map.usageType]?.trim() || '' : '',
      region: map.region ? raw[map.region]?.trim() || '' : '',
      resourceId: map.resourceId ? raw[map.resourceId]?.trim() || '' : '',
      usageAmount: map.usageAmount ? parseFloat(raw[map.usageAmount]) || 0 : 0,
      cost,
    });
  }
  if (rows.length === 0) {
    errors.push('No valid billing rows found in the file.');
  }
  return { rows, errors };
}
