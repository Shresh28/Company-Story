import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings, normalizeDate, normalizeMoney, financialYearStart } from '../src/lib/processFilings.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));
const account = (id, year, overrides = {}) => ({
  id, form: 'Accounts', filed: '2023-10-01', financial_year: year,
  unit: 'rupees', revenue: 100, profit: 10, ...overrides,
});

test('dates are strict calendar dates in either supported format', () => {
  assert.equal(normalizeDate('29/10/2019'), '2019-10-29');
  assert.equal(normalizeDate('2020-02-29'), '2020-02-29');
  for (const value of ['31/02/2020', '2021-02-29', '2020-13-01', '', null]) {
    assert.equal(normalizeDate(value), null);
  }
  assert.equal(financialYearStart('1999-00'), 1999);
  assert.equal(financialYearStart('2020-22'), null);
});

test('money converts to safe whole INR without floating point artefacts', () => {
  assert.equal(normalizeMoney(1124.6, 'lakhs'), 112460000);
  assert.equal(normalizeMoney(6.38, 'crores'), 63800000);
  assert.equal(normalizeMoney(-22.6, 'lakhs'), -2260000);
  assert.equal(normalizeMoney(0.1, 'rupees'), null);
  assert.equal(normalizeMoney(5, 'unknown'), null);
  assert.equal(normalizeMoney(null), null);
});

test('supplied records are preserved and revisions and duplicates are accounted for', () => {
  const original = structuredClone(source);
  const result = processFilings(source);
  assert.deepEqual(source, original);
  assert.deepEqual(result.rows.map(r => r.raw), original.filings);
  assert.deepEqual(result.counts, { original: 19, included: 17, accounts: 8, duplicate: 1, superseded: 1 });
  assert.equal(result.rows.filter(r => r.id === 'S1081')[1].status, 'duplicate');
  assert.equal(result.rows.find(r => r.id === 'S1166').status, 'superseded');
  assert.equal(result.financials.find(r => r.financialYear === '2021-22').filingId, 'S1171');
  result.rows[0].raw.directors.push('Test');
  assert.deepEqual(source, original);
});

test('metrics use INR, revised accounts and consecutive years only', () => {
  const { financials, overview } = processFilings(source);
  const year = label => financials.find(r => r.financialYear === label);
  assert.equal(financials.length, 9);
  assert.equal(year('2016-17').profitInr, -310000);
  assert.equal(year('2017-18').revenueInr, 9640000);
  assert.equal(year('2020-21').missing, true);
  assert.equal(year('2021-22').revenueChangePct, null);
  assert.equal(year('2021-22').profitInr, 2980000);
  assert.equal(year('2022-23').revenueInr, 63800000);
  assert.equal(year('2023-24').revenueInr, 89100000);
  assert.equal(year('2023-24').profitInr, 7700000);
  assert.equal(overview.latestFinancial.revenueInr, 112460000);
  assert.equal(overview.latestFinancial.profitInr, 10230000);
  assert.ok(Math.abs(overview.latestFinancial.marginPct - 10230000 / 112460000 * 100) < 1e-9);
  assert.ok(year('2017-18').revenueChangePct > 0);
});

test('all dashboard views and data quality signals are available', () => {
  const result = processFilings(source);
  assert.deepEqual(result.overview.directors, ['Meera Joshi', 'Farah Khan']);
  assert.equal(result.overview.latestShareholders, 5);
  assert.equal(result.overview.incorporation.capitalInr, 100000);
  assert.equal(result.returns.length, 3);
  assert.equal(result.funding.length, 3);
  assert.equal(result.timeline.length, 6);
  assert.deepEqual(result.timeline.map(r => r.filed), result.timeline.map(r => r.filed).sort());
  const codes = result.issues.map(i => i.code);
  for (const code of ['duplicate-id', 'superseded-accounts', 'missing-accounts',
    'inferred-unit', 'loan-chronology', 'mixed-date-formats', 'mixed-money-units']) {
    assert.ok(codes.includes(code), code);
  }
});

test('invalid records and conflicting IDs remain visible and do not double count', () => {
  const result = processFilings({ filings: [
    account('A', '2021-22'), account('A', '2021-22', { revenue: 200 }),
    account('B', '2022-23', { unit: null }), account('C', '2023-24', { filed: '31/02/2024' }), null,
  ] });
  assert.deepEqual(result.rows.map(r => r.status), ['included', 'conflict', 'invalid', 'invalid', 'invalid']);
  assert.equal(result.financials.length, 1);
  assert.ok(result.issues.some(i => i.code === 'conflicting-id'));
  assert.throws(() => processFilings({}), TypeError);
});

test('ambiguous accounts are flagged and zero revenue avoids division by zero', () => {
  const result = processFilings({ filings: [
    account('A', '2021-22', { revenue: 0 }),
    account('B', '2022-23', { filed: '2023-09-01' }),
    account('C', '2022-23', { filed: '2023-10-01' }),
  ] });
  assert.equal(result.financials[0].marginPct, null);
  assert.equal(result.financials[1].revenueChangePct, null);
  assert.equal(result.financials[1].filingId, 'C');
  assert.ok(result.issues.some(i => i.code === 'ambiguous-accounts'));
});

test('explicit revisions take precedence over unmarked filings', () => {
  const result = processFilings({ filings: [
    account('A', '2021-22', { note: 'Revised', filed: '2022-10-01' }),
    account('B', '2021-22', { filed: '2023-10-01' }),
  ] });
  assert.equal(result.financials[0].filingId, 'A');
  assert.equal(result.rows[1].status, 'superseded');
});
