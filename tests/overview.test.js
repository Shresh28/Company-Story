import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { processFilings } from '../src/lib/processFilings.js';
import { fixtures } from './fixtures/scenarios.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));
let server;
let Overview;
let Financials;
let Timeline;
let Governance;
let DataQuality;
let DashboardPreview;
before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    ssr: { optimizeDeps: { noDiscovery: true, include: [] } },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  Overview = (await server.ssrLoadModule('/src/Overview.jsx')).default;
  Financials = (await server.ssrLoadModule('/src/Financials.jsx')).default;
  Timeline = (await server.ssrLoadModule('/src/Timeline.jsx')).default;
  Governance = (await server.ssrLoadModule('/src/Governance.jsx')).default;
  DataQuality = (await server.ssrLoadModule('/src/DataQuality.jsx')).default;
  DashboardPreview = (await server.ssrLoadModule('/src/DashboardPreview.jsx')).default;
});
after(async () => { await server?.close(); });

test('overview uses the latest eligible filings in date order', () => {
  const result = processFilings(source);
  const { recentEvents, latestAnnualReturn, latestAllotment } = result.overview;
  assert.equal(latestAnnualReturn.financialYear, '2022-23');
  assert.equal(latestAllotment.id, 'S1077');
  assert.equal(recentEvents[0].id, 'S1266');
  assert.ok(recentEvents.every(row => row.status === 'included'));
  assert.deepEqual(recentEvents.map(row => row.filed), recentEvents.map(row => row.filed).sort().reverse());
});

test('overview renders processed metrics, highlights and recent events', () => {
  const html = renderToStaticMarkup(React.createElement(Overview, { data: processFilings(source) }));
  for (const text of ['Latest revenue', '11,24,60,000', '1,02,30,000', '2024-25',
    '2022-23', '11 Jul 2016', 'Company highlights', 'Meera Joshi', 'Recent events']) {
    assert.ok(html.includes(text), text);
  }
});

test('missing data has clear fallbacks and zero values remain visible', () => {
  const empty = renderToStaticMarkup(React.createElement(Overview, { data: processFilings({ filings: [] }) }));
  assert.ok(empty.includes('Not available'));
  assert.ok(empty.includes('No filing activity available.'));
  const data = processFilings({ filings: [
    { id: 'A', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'rupees', revenue: 0, profit: 0 },
    { id: 'B', form: 'Annual return', filed: '2023-10-02', financial_year: '2022-23', shareholders: 0 },
  ] });
  const html = renderToStaticMarkup(React.createElement(Overview, { data }));
  assert.ok(html.includes('₹0'));
  assert.ok(html.includes('0 shareholders'));
  assert.ok(!html.includes('NaN'));
});

test('financials render charts, filing references and review notes', () => {
  const html = renderToStaticMarkup(React.createElement(Financials, { data: processFilings(source) }));
  for (const text of ['Revenue', 'Profit', 'S1171', '2020-21', 'Missing accounts',
    'Revenue outlier', 'Revenue growth needs review', 'Loss', 'Profit growth', 'Revised']) {
    assert.ok(html.includes(text), text);
  }
  const empty = renderToStaticMarkup(React.createElement(Financials, { data: processFilings({ filings: [] }) }));
  assert.ok(empty.includes('No financial accounts are available.'));
});

test('timeline renders event descriptions, references and original conflicting dates', () => {
  const html = renderToStaticMarkup(React.createElement(Timeline, { data: processFilings(source) }));
  for (const text of ['Company incorporated', 'Director joined', 'Shares allotted', 'Loan repaid',
    'S1001', 'S1102', 'S1190', 'Date conflict', '2019-06-30', '2020-01-20', 'View original record']) {
    assert.ok(html.includes(text), text);
  }
  const empty = renderToStaticMarkup(React.createElement(Timeline, { data: processFilings({ filings: [] }) }));
  assert.ok(empty.includes('No company events are available.'));
});

test('governance renders history, references, gaps and empty states', () => {
  const html = renderToStaticMarkup(React.createElement(Governance, { data: processFilings(source) }));
  for (const text of ['Director history', 'Arvind Rao', 'Farah Khan', 'S1130', 'S1131',
    'Shareholder counts', 'intervening years unavailable', 'S1205', 'S1077', '15,000 shares']) {
    assert.ok(html.includes(text), text);
  }
  const empty = renderToStaticMarkup(React.createElement(Governance, { data: processFilings({ filings: [] }) }));
  assert.ok(empty.includes('No director records available.'));
  assert.ok(empty.includes('No valid annual return counts available.'));
  assert.ok(empty.includes('No share allotments available.'));
});

test('data quality renders explanations, references and original records', () => {
  const html = renderToStaticMarkup(React.createElement(DataQuality, { data: processFilings(source) }));
  for (const text of ['Duplicate filing', 'Revised accounts', 'Missing financial year', 'Unusual revenue',
    'Inconsistent date formats', 'Loan chronology conflict', 'Large financial change', 'Handling',
    'S1171', 'S1166', 'S1190', 'S1102', 'Adjacent filings for context', 'capital_inr']) {
    // The incorporation record is included among the mixed-date references.
    assert.ok(html.includes(text), text);
  }
  const empty = renderToStaticMarkup(React.createElement(DataQuality, { data: processFilings({ filings: [] }) }));
  assert.ok(empty.includes('No issues in this category.'));
});

test('all dashboard sections render empty, malformed and long-content data', () => {
  for (const [scenario, source] of Object.entries(fixtures)) {
    const data = processFilings(source);
    for (const section of ['overview', 'financials', 'timeline', 'governance', 'ownership', 'filings', 'quality']) {
      const html = renderToStaticMarkup(React.createElement(DashboardPreview, { section, data }));
      assert.ok(html.length > 0, scenario + ' / ' + section);
      assert.ok(!html.includes('NaN'), scenario + ' / ' + section);
    }
  }
});
