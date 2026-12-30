import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildGovernanceView } from '../src/lib/governanceView.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));

test('governance shows recorded directors, allotments and observed count changes', () => {
  const view = buildGovernanceView(processFilings(source));
  assert.deepEqual(view.management.map(row => row.form), ['Incorporation', 'Director left', 'Director joined']);
  assert.deepEqual(view.directors, ['Meera Joshi', 'Farah Khan']);
  assert.equal(view.latestAllotment.id, 'S1077');
  assert.equal(view.latestAllotment.raisedInr, 4500000);
  assert.deepEqual(view.history.map(row => row.shareholders), [2, 2, 5]);
  assert.deepEqual(view.history.map(row => row.change), [null, 0, 3]);
  assert.equal(view.history[2].gap, true);
  assert.equal(view.history[2].previousYear, '2017-18');
  assert.equal(view.latestReturn.id, 'S1205');
});

test('multiple annual returns retain references and use the latest filing provisionally', () => {
  const data = processFilings({ filings: [
    { id: 'A', form: 'Annual return', filed: '2023-10-01', financial_year: '2022-23', shareholders: 2 },
    { id: 'B', form: 'Annual return', filed: '2023-11-01', financial_year: '2022-23', shareholders: 0 },
    { id: 'C', form: 'Annual return', financial_year: '2023-24', shareholders: 8 },
    { id: 'D', form: 'Director joined', name: 'One' },
  ] });
  const view = buildGovernanceView(data);
  assert.equal(view.history.length, 1);
  assert.equal(view.latestReturn.id, 'B');
  assert.equal(view.latestReturn.shareholders, 0);
  assert.equal(view.history[0].alternatives[0].id, 'A');
  assert.equal(view.management[0].filed, null);
  assert.equal(view.management[0].status, 'invalid');
  assert.deepEqual(view.directors, []);
});

test('empty governance data has no inferred management or ownership', () => {
  const view = buildGovernanceView(processFilings({ filings: [] }));
  assert.deepEqual(view.history, []);
  assert.deepEqual(view.management, []);
  assert.equal(view.latestReturn, null);
  assert.equal(view.latestAllotment, null);
});
