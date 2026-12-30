import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildFinancialView, chartDomain, lineSegments } from '../src/lib/financialView.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));

test('financial view retains selected filing provenance, losses and gaps', () => {
  const rows = buildFinancialView(processFilings(source));
  const year = y => rows.find(r => r.financialYear === y);
  assert.equal(year('2021-22').filingId, 'S1171');
  assert.equal(year('2021-22').filed, '2022-12-15');
  assert.equal(year('2021-22').revised, true);
  assert.equal(year('2020-21').missing, true);
  assert.equal(year('2020-21').revenueInr, null);
  assert.equal(year('2016-17').loss, true);
  assert.equal(year('2019-20').loss, true);
  assert.equal(year('2023-24').outlier, true);
  assert.equal(year('2023-24').growthNeedsReview, true);
  assert.equal(year('2024-25').growthNeedsReview, true);
  assert.equal(year('2021-22').profitChangePct, null);
  assert.equal(year('2017-18').profitChangePct, null);
  assert.equal(year('2019-20').profitChangePct < -100, true);
  assert.equal(year('2019-20').largeProfitChange, true);
});

test('chart domains include zero and negative values with finite ticks', () => {
  for (const values of [[0, 0], [null], [-0.22, 0.5, 1.02], [-4, -1], [0, 11.2]]) {
    const domain = chartDomain(values);
    assert.ok(domain.min <= 0 && domain.max >= 0 && domain.max > domain.min);
    assert.ok(domain.ticks.every(Number.isFinite));
    for (const value of values.filter(Number.isFinite)) assert.ok(value >= domain.min && value <= domain.max);
  }
});

test('chart lines break at missing years and preserve zero values', () => {
  const segments = lineSegments([2, null, 0, -1, null, 4], i => i, v => v);
  assert.deepEqual(segments.map(s => s.map(p => p.index)), [[0], [2, 3], [5]]);
  assert.equal(segments[1][0].y, 0);
});

test('empty accounts produce an empty view', () => {
  assert.deepEqual(buildFinancialView(processFilings({ filings: [] })), []);
});
