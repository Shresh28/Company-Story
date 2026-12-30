import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildFinancialView } from '../src/lib/financialView.js';
import { buildTimelineView } from '../src/lib/timelineView.js';
import { buildQualityView } from '../src/lib/qualityView.js';
import { buildCompanyStory } from '../src/lib/companyStory.js';
import { formatInr, formatPercent } from '../src/lib/display.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('only the exact S1239 source is interpreted as crores, without changing records', () => {
  const original = structuredClone(source);
  const data = processFilings(source);
  const corrected = data.rows.find(row => row.id === 'S1239');
  assert.deepEqual(corrected.raw, original.filings.find(row => row.id === 'S1239'));
  assert.deepEqual(corrected.unitInterpretation, { sourceUnit: 'lakhs', interpretedUnit: 'crores' });
  assert.equal(corrected.revenueInr, 89_100_000);
  assert.equal(corrected.profitInr, 7_700_000);
  assert.deepEqual(source, original);
  assert.deepEqual(data.rows.map(row => row.raw), original.filings);
  assert.equal(data.rows.filter(row => row.unitInterpretation).length, 1);
  const changed = { ...corrected.raw, revenue: 9 };
  const other = { ...corrected.raw, id: 'OTHER' };
  const uncorrected = processFilings({ filings: [changed, other] });
  assert.equal(uncorrected.rows[0].revenueInr, 900_000);
  assert.equal(uncorrected.rows[1].revenueInr, 891_000);
  assert.ok(uncorrected.rows.every(row => !row.unitInterpretation));
});

test('corrected values drive margins and consecutive growth on both sides', () => {
  const data = processFilings(source);
  const rows = buildFinancialView(data);
  const year = label => rows.find(row => row.financialYear === label);
  const corrected = year('2023-24');
  assert.equal(corrected.filingId, 'S1239');
  assert.equal(corrected.revenueInr, 89_100_000);
  assert.equal(corrected.profitInr, 7_700_000);
  close(corrected.marginPct, 77 / 891 * 100);
  close(corrected.revenueChangePct, (891 - 638) / 638 * 100);
  close(corrected.profitChangePct, (77 - 54) / 54 * 100);
  close(year('2024-25').revenueChangePct, (1124.6 - 891) / 891 * 100);
  close(year('2024-25').profitChangePct, (102.3 - 77) / 77 * 100);
  assert.equal(data.overview.recentEvents.find(row => row.id === 'S1239').revenueInr, 89_100_000);
  assert.equal(buildTimelineView(data).find(row => row.id === 'S1239').profitInr, 7_700_000);
});

test('quality prioritises the inferred unit and excludes ordinary financial changes', () => {
  const data = processFilings(source);
  const view = buildQualityView(data);
  assert.equal(view.issues[0].code, 'inferred-unit');
  assert.equal(view.issues[0].records[0].raw.unit, 'lakhs');
  assert.ok(!view.issues.some(issue => ['large-financial-change', 'revenue-outlier'].includes(issue.code)));
  assert.ok(buildFinancialView(data).some(row => row.largeChange));
  const synthetic = processFilings({ filings: [
    { id: 'A', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'rupees', revenue: 100, profit: 5 },
    { id: 'B', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'rupees', revenue: 1, profit: 1 },
    { id: 'C', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'rupees', revenue: 200, profit: 10 },
  ] });
  assert.ok(buildFinancialView(synthetic).some(row => row.largeChange));
  assert.equal(synthetic.issues.length, 0);
  assert.ok(!buildQualityView(synthetic).issues.some(issue => issue.code === 'revenue-outlier'));
});

test('story and signed formatting reflect the source without unsupported filing claims', () => {
  const story = buildCompanyStory(processFilings(source)).join(' ');
  for (const text of ['2016-17', '2019-20', 'Arvind Rao leaving', 'Farah Khan joining', 'S1239', 'verification']) {
    assert.ok(story.includes(text), text);
  }
  assert.ok(!/late|not filed/i.test(story));
  assert.equal(formatInr(-2_260_000), '−₹22,60,000');
  assert.equal(formatPercent(-11.4), '−11.4%');
  assert.equal(formatInr(0), '₹0');
});
