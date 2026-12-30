export const LARGE_CHANGE_PCT = 50;
export const CRORE = 10_000_000;

// Keep the reported values and attach provenance and review signals for display.
export function buildFinancialView(data) {
  const filings = new Map(data.rows.filter(r => r.status === 'included' && r.form === 'Accounts')
    .map(r => [r.id, r]));
  const outlierIndexes = new Set(data.issues.filter(i => i.code === 'revenue-outlier')
    .flatMap(i => i.recordIndexes));
  const rows = data.financials.map(row => {
    const filing = filings.get(row.filingId);
    const outlier = !!filing && outlierIndexes.has(filing.index);
    return {
      ...row, filed: filing?.filed ?? null, revised: filing?.revised ?? false,
      loss: row.profitInr !== null && row.profitInr < 0,
      outlier,
      largeChange: row.revenueChangePct !== null && Math.abs(row.revenueChangePct) >= LARGE_CHANGE_PCT,
    };
  });
  return rows.map((row, index) => {
    const previous = rows[index - 1];
    // A negative or zero prior profit makes percentage growth hard to interpret.
    const profitChangePct = !row.missing && previous && !previous.missing && previous.profitInr > 0
      ? (row.profitInr - previous.profitInr) / previous.profitInr * 100 : null;
    return {
      ...row, profitChangePct,
      largeProfitChange: profitChangePct !== null && Math.abs(profitChangePct) >= LARGE_CHANGE_PCT,
      growthNeedsReview: row.revenueChangePct !== null &&
        (row.outlier || !!previous?.outlier),
    };
  });
}

// Include zero and choose readable tick intervals for both positive and negative values.
export function chartDomain(values, tickCount = 4) {
  const valid = values.filter(Number.isFinite);
  const min = Math.min(0, ...valid);
  const max = Math.max(0, ...valid);
  if (min === max) return { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  const rough = (max - min) / tickCount;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map(n => n * power).find(n => n >= rough) ?? power * 10;
  const low = Math.floor(min / step) * step;
  const high = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 },
    (_, i) => Number((low + i * step).toPrecision(12)));
  return { min: low, max: high, ticks };
}

// Each missing value starts a new segment, so the chart never bridges a gap.
export function lineSegments(values, x, y) {
  const segments = [];
  let segment = [];
  values.forEach((value, index) => {
    if (!Number.isFinite(value)) {
      if (segment.length) segments.push(segment);
      segment = [];
    } else {
      segment.push({ index, x: x(index), y: y(value) });
    }
  });
  if (segment.length) segments.push(segment);
  return segments;
}
