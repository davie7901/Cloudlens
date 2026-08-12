import type { AnalysisResult } from './types';

const fmt = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

const monthName = (period: string) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export function buildNarrative(a: Omit<AnalysisResult, 'narrative'>): string[] {
  const lines: string[] = [];
  const current = monthName(a.currentPeriod);

  if (!a.previousPeriod) {
    lines.push(
      `Your ${current} cloud bill totals ${fmt(a.currentTotal)}. Upload at least two months of data to see what changed month over month.`
    );
  } else {
    const previous = monthName(a.previousPeriod);
    const delta = a.currentTotal - a.previousTotal;
    const pct = a.previousTotal > 0 ? (delta / a.previousTotal) * 100 : 0;
    if (Math.abs(delta) < 1) {
      lines.push(
        `Your ${current} bill is ${fmt(a.currentTotal)}, essentially flat versus ${previous}.`
      );
    } else {
      lines.push(
        `Your ${current} bill is ${fmt(a.currentTotal)}, ${
          delta > 0 ? 'up' : 'down'
        } ${fmt(Math.abs(delta))} (${Math.abs(pct).toFixed(1)}%) versus ${previous} (${fmt(
          a.previousTotal
        )}).`
      );
    }

    const increases = a.drivers.filter((d) => d.delta > 0).slice(0, 3);
    if (increases.length > 0) {
      const parts = increases.map((d) => {
        const label = d.usageType ? `${d.service} (${d.usageType})` : d.service;
        return d.kind === 'new'
          ? `${label} — new cost of ${fmt(d.delta)}`
          : `${label} — up ${fmt(d.delta)}${
              d.pctChange !== null ? ` (${d.pctChange.toFixed(0)}%)` : ''
            }`;
      });
      lines.push(`The biggest drivers of the increase: ${parts.join('; ')}.`);
    }

    const decreases = a.drivers.filter((d) => d.delta < 0).slice(0, 2);
    if (decreases.length > 0) {
      const parts = decreases.map(
        (d) => `${d.usageType ? `${d.service} (${d.usageType})` : d.service} — down ${fmt(Math.abs(d.delta))}`
      );
      lines.push(`Offsetting decreases: ${parts.join('; ')}.`);
    }
  }

  if (a.serviceTotals.length > 0) {
    const top = a.serviceTotals.slice(0, 3);
    const share =
      a.currentTotal > 0
        ? (top.reduce((s, t) => s + t.cost, 0) / a.currentTotal) * 100
        : 0;
    lines.push(
      `Your top ${top.length} services (${top
        .map((t) => t.service)
        .join(', ')}) account for ${share.toFixed(0)}% of this month's spend.`
    );
  }

  const totalSavings = a.recommendations.reduce(
    (s, r) => s + r.estimatedMonthlySavings,
    0
  );
  if (totalSavings > 0) {
    lines.push(
      `We identified ${a.recommendations.length} savings opportunities worth an estimated ${fmt(
        totalSavings
      )}/month${
        a.currentTotal > 0
          ? ` (${((totalSavings / a.currentTotal) * 100).toFixed(0)}% of your bill)`
          : ''
      }. Start with the low-risk, low-effort items below.`
    );
  }

  return lines;
}
