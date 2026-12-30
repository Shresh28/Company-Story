import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildQualityView } from '../src/lib/qualityView.js';
import { fixtures } from './fixtures/scenarios.js';

const bytes = readFileSync(new URL('../src/data/filings.json', import.meta.url));

test('the supplied source file matches its original SHA256', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex').toUpperCase(),
    'BA2E47F2F4185975D3F34483F1397BAF8E0A6DB06C57D84D1BADDD862DADFF1C');
});

test('every financial value and issue can be traced to original records', () => {
  const source = JSON.parse(bytes);
  const data = processFilings(source);
  for (const year of data.financials.filter(row => !row.missing)) {
    const filing = data.rows.find(row => row.id === year.filingId && row.status === 'included');
    assert.ok(filing);
    const raw = source.filings[filing.index];
    const factor = { rupees: 1, lakhs: 100000, crores: 10000000 }[raw.unit];
    assert.equal(year.revenueInr, Math.round(raw.revenue * factor));
    assert.equal(year.profitInr, Math.round(raw.profit * factor));
    assert.equal(year.filingId, raw.id);
  }
  for (const issue of buildQualityView(data).issues) {
    assert.ok(issue.records.length || issue.code === 'missing-accounts');
    for (const row of [...issue.records, ...issue.related]) assert.deepEqual(row.raw, source.filings[row.index]);
  }
});

test('malformed and long source values are retained safely', () => {
  for (const fixture of Object.values(fixtures)) {
    const original = structuredClone(fixture);
    const data = processFilings(fixture);
    assert.deepEqual(fixture, original);
    assert.deepEqual(data.rows.map(row => row.raw), original.filings);
    assert.doesNotThrow(() => buildQualityView(data));
  }
  const invalid = processFilings(fixtures.invalid);
  assert.equal(invalid.counts.included, 0);
  assert.equal(invalid.company, null);
  assert.equal(invalid.rows[1].id, null);
});
