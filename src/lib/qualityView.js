import { buildFinancialView, LARGE_CHANGE_PCT } from './financialView.js';
import { buildTimelineView } from './timelineView.js';

const explanations = {
  'duplicate-id': ['Duplicate filing', 'The repeated record is excluded from calculations. Both originals remain available.'],
  'conflicting-id': ['Conflicting filing ID', 'The first valid record is retained for calculations. The conflicting record is excluded and needs review.'],
  'invalid-record': ['Invalid or incomplete record', 'The record is excluded from calculations until its required fields can be verified.'],
  'superseded-accounts': ['Superseded accounts', 'The selected account filing is used for the financial year. The earlier or unselected filing remains available.'],
  'revised-accounts': ['Revised accounts', 'The explicitly revised filing is preferred for this year. Original filings remain unchanged.'],
  'ambiguous-accounts': ['Multiple accounts for one year', 'The preferred revision, or the latest eligible filing when no revision is marked, is used provisionally. Verify which filing is authoritative.'],
  'missing-accounts': ['Missing financial year', 'The year is displayed as a gap. No revenue, profit or growth is inferred for the missing accounts.'],
  'revenue-outlier': ['Unusual revenue', 'The reported amount is kept. The year is flagged because revenue differs at least tenfold from both adjacent years. Verify the amount and unit.'],
  'large-financial-change': ['Large financial change', `Changes of at least ${LARGE_CHANGE_PCT}% are marked for context. The reported values are retained. Growth uses consecutive years, and profit growth requires positive prior profit.`],
  'mixed-date-formats': ['Inconsistent date formats', 'Valid dates are normalized to ISO format for sorting and display. Original date strings are preserved.'],
  'mixed-money-units': ['Mixed monetary units', 'Account amounts are converted to INR for comparison. The original amounts and units remain in each record.'],
  'loan-chronology': ['Loan chronology conflict', 'Both dates are retained and flagged. Filing dates are shown as recorded. Matching uses lender and amount, so loan identity should be verified.'],
  'event-date-conflict': ['Conflicting event dates', 'Both source dates are preserved for review. Invalid dates are excluded from calculations.'],
};

export function buildQualityView(data) {
  const byIndex = new Map(data.rows.map(row => [row.index, row]));
  const byId = new Map(data.rows.filter(row => row.status === 'included').map(row => [row.id, row]));
  const issues = data.issues.map((issue, index) => {
    let indexes = [...issue.recordIndexes];
    if (issue.code === 'revised-accounts') {
      const selected = byIndex.get(indexes[0]);
      indexes.push(...data.rows.filter(row => row.form === 'Accounts' && row.year === selected?.year &&
        row.status === 'superseded').map(row => row.index));
    }
    const related = issue.code === 'missing-accounts' && Number.isInteger(issue.year)
      ? [data.financials.filter(row => row.year < issue.year && !row.missing).at(-1),
        data.financials.find(row => row.year > issue.year && !row.missing)]
        .map(row => byId.get(row?.filingId)).filter(Boolean) : [];
    const [title, handling] = explanations[issue.code] ?? [
      'Data issue', 'The original records are preserved. Review the processing result and source records.',
    ];
    return { ...issue, key: issue.code + '-' + index, title, handling,
      records: [...new Set(indexes)].map(i => byIndex.get(i)).filter(Boolean), related };
  });
  const seenConflicts = new Set();
  for (const event of buildTimelineView(data)) {
    for (const warning of event.warnings.filter(w => w.code === 'event-date-conflict')) {
      const key = warning.references.map(ref => ref.index).sort((a, b) => a - b).join('-');
      if (seenConflicts.has(key)) continue;
      seenConflicts.add(key);
      const [title, handling] = explanations['event-date-conflict'];
      issues.push({ code: warning.code, key: 'event-date-conflict-' + key, severity: 'warning',
        title, handling, message: warning.message,
        records: warning.references.map(ref => byIndex.get(ref.index)).filter(Boolean), related: [] });
    }
  }

  const financials = buildFinancialView(data);
  for (let i = 1; i < financials.length; i++) {
    const row = financials[i];
    const previous = financials[i - 1];
    if (!row.largeChange && !row.largeProfitChange) continue;
    const changes = [
      row.largeChange && 'revenue ' + row.revenueChangePct.toFixed(1) + '%',
      row.largeProfitChange && 'profit ' + row.profitChangePct.toFixed(1) + '%',
    ].filter(Boolean);
    issues.push({
      code: 'large-financial-change', key: 'large-financial-change-' + row.year, severity: 'info',
      title: explanations['large-financial-change'][0], handling: explanations['large-financial-change'][1],
      message: `${row.financialYear} compared with ${previous.financialYear} shows ${changes.join(' and ')} change.`,
      records: [byId.get(previous.filingId), byId.get(row.filingId)].filter(Boolean), related: [],
    });
  }
  const counts = { all: issues.length, error: 0, warning: 0, info: 0 };
  for (const issue of issues) if (Object.hasOwn(counts, issue.severity)) counts[issue.severity]++;
  return { issues, counts };
}
