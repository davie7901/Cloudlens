import type { AnalysisResult, BillingRow, ChangeDriver } from './types';
import { buildRecommendations } from './recommend';
import { buildNarrative } from './narrative';

const month = (date: string) => date.slice(0, 7);

export function analyze(rows: BillingRow[]): AnalysisResult {
  const periods = [...new Set(rows.map((r) => month(r.date)))].sort();
  const currentPeriod = periods[periods.length - 1];
  const previousPeriod = periods.length > 1 ? periods[periods.length - 2] : null;

  const totalsByPeriod: Record<string, number> = {};
  for (const p of periods) totalsByPeriod[p] = 0;
  for (const r of rows) totalsByPeriod[month(r.date)] += r.cost;

  const groupKey = (r: BillingRow) => `${r.service}||${r.usageType}||${r.region}`;
  const sumByGroup = (period: string) => {
    const map = new Map<string, number>();
    for (const r of rows) {
      if (month(r.date) !== period) continue;
      const k = groupKey(r);
      map.set(k, (map.get(k) ?? 0) + r.cost);
    }
    return map;
  };

  const current = sumByGroup(currentPeriod);
  const previous = previousPeriod ? sumByGroup(previousPeriod) : new Map<string, number>();

  const keys = new Set([...current.keys(), ...previous.keys()]);
  const drivers: ChangeDriver[] = [];
  for (const k of keys) {
    const [service, usageType, region] = k.split('||');
    const prev = previous.get(k) ?? 0;
    const curr = current.get(k) ?? 0;
    const delta = curr - prev;
    if (Math.abs(delta) < 0.01) continue;
    drivers.push({
      service,
      usageType,
      region,
      previousCost: prev,
      currentCost: curr,
      delta,
      pctChange: prev > 0 ? (delta / prev) * 100 : null,
      kind:
        prev === 0 ? 'new' : curr === 0 ? 'removed' : delta > 0 ? 'increase' : 'decrease',
    });
  }
  drivers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const serviceTotalMap = new Map<string, number>();
  for (const r of rows) {
    if (month(r.date) !== currentPeriod) continue;
    serviceTotalMap.set(r.service, (serviceTotalMap.get(r.service) ?? 0) + r.cost);
  }
  const serviceTotals = [...serviceTotalMap.entries()]
    .map(([service, cost]) => ({ service, cost }))
    .sort((a, b) => b.cost - a.cost);

  const dailyMap = new Map<string, number>();
  for (const r of rows) dailyMap.set(r.date, (dailyMap.get(r.date) ?? 0) + r.cost);
  const dailyTotals = [...dailyMap.entries()]
    .map(([date, cost]) => ({ date, cost }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const currentTotal = totalsByPeriod[currentPeriod] ?? 0;
  const previousTotal = previousPeriod ? totalsByPeriod[previousPeriod] ?? 0 : 0;

  const recommendations = buildRecommendations(rows, currentPeriod, drivers);

  const partial = {
    periods,
    totalsByPeriod,
    currentPeriod,
    previousPeriod,
    currentTotal,
    previousTotal,
    drivers,
    recommendations,
    serviceTotals,
    dailyTotals,
  };
  return { ...partial, narrative: buildNarrative(partial) };
}
