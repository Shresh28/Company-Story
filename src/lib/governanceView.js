import { buildTimelineView } from './timelineView.js';

export function buildGovernanceView(data) {
  const events = buildTimelineView(data);
  const management = events.filter(row => ['Incorporation', 'Director joined', 'Director left'].includes(row.form));
  const allotments = events.filter(row => row.form === 'Share allotment');
  const returnsByYear = new Map();
  for (const row of data.returns) {
    if (!returnsByYear.has(row.year)) returnsByYear.set(row.year, []);
    returnsByYear.get(row.year).push(row);
  }
  // Multiple returns for a year are shown as a review signal. Use the latest
  // filed return for the count history and retain all references for inspection.
  const history = [...returnsByYear.entries()].sort(([a], [b]) => a - b).map(([, records]) => {
    const sorted = [...records].sort((a, b) => a.filed.localeCompare(b.filed) || a.index - b.index);
    const selected = sorted.at(-1);
    return { ...selected, alternatives: sorted.slice(0, -1), previousYear: null, change: null, gap: false };
  });
  for (let i = 1; i < history.length; i++) {
    const previous = history[i - 1];
    history[i].previousYear = previous.financialYear;
    history[i].change = history[i].shareholders - previous.shareholders;
    history[i].gap = history[i].year !== previous.year + 1;
  }
  return {
    management, allotments, history,
    latestReturn: history.at(-1) ?? null,
    latestAllotment: allotments.filter(row => row.status === 'included').at(-1) ?? null,
    directors: data.overview.directors,
  };
}
