import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { filterFilingRows } from '../src/lib/filingSearch.js';

const rows = processFilings(JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url)))).rows;

test('filing search finds original records and combines with type filters', () => {
  assert.equal(filterFilingRows(rows, '', '').length, 19);
  assert.deepEqual(filterFilingRows(rows, ' s1081 ', '').map(r => r.status), ['included', 'duplicate']);
  assert.equal(filterFilingRows(rows, 'sample bank', 'Loan registered').length, 1);
  assert.equal(filterFilingRows(rows, '2021-22', 'Accounts').length, 2);
  assert.equal(filterFilingRows(rows, 'S1171', 'Annual return').length, 0);
});
