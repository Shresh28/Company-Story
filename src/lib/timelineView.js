const EVENT_TYPES = new Set([
  'Incorporation', 'Director joined', 'Director left', 'Share allotment', 'Loan registered', 'Loan repaid',
]);

function sourceDate(row) {
  const value = row.raw?.filed;
  if (value == null || value === '') return null;
  return typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value);
}

// Include invalid and conflicting event records for review, without adding
// them to the accepted timeline used for calculations and director history.
export function buildTimelineView(data) {
  const byIndex = new Map(data.rows.map(row => [row.index, row]));
  const eventRows = data.rows.filter(row => (EVENT_TYPES.has(row.form) && row.status !== 'duplicate') ||
    (row.form === 'Accounts' && row.status === 'included'));
  const byId = new Map();
  for (const row of eventRows) {
    if (typeof row.id !== 'string' || !row.id) continue;
    if (!byId.has(row.id)) byId.set(row.id, []);
    byId.get(row.id).push(row);
  }
  const reference = record => ({ index: record.index, id: record.id, filed: record.filed, sourceDate: sourceDate(record) });
  const relevant = data.issues.filter(issue =>
    ['loan-chronology', 'conflicting-id', 'invalid-record'].includes(issue.code));
  return eventRows.map(row => {
      const warnings = relevant.filter(issue => issue.recordIndexes.includes(row.index)).map(issue => {
        const references = issue.recordIndexes.map(index => byIndex.get(index)).filter(Boolean)
          .map(reference);
        const dates = new Set(references.map(ref => ref.filed ?? ref.sourceDate));
        const dateConflict = issue.code === 'loan-chronology' || (issue.code === 'conflicting-id' && dates.size > 1);
        return { ...issue, references, dateConflict };
      });
      const sameId = byId.get(row.id) ?? [];
      const dates = new Set(sameId.map(record => record.filed ?? sourceDate(record)).filter(Boolean));
      if (dates.size > 1 && !warnings.some(warning => warning.dateConflict)) {
        warnings.push({ code: 'event-date-conflict', dateConflict: true,
          message: 'Records with this filing ID report different dates. Verify the original records.',
          references: sameId.map(reference) });
      }
      return { ...row, sourceDate: sourceDate(row), warnings };
    })
    .sort((a, b) => {
      if (!a.filed && !b.filed) return a.index - b.index;
      if (!a.filed) return 1;
      if (!b.filed) return -1;
      return a.filed.localeCompare(b.filed) || a.index - b.index;
    });
}
