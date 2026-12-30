import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildQualityView } from '../src/lib/qualityView.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));

test('quality view explains all issues and retains filing references', () => {
  const original = structuredClone(source);
  const data = processFilings(source);
  const { issues, counts } = buildQualityView(data);
  const codes = new Set(issues.map(issue => issue.code));
  for (const code of ['duplicate-id', 'superseded-accounts', 'revised-accounts', 'missing-accounts',
    'inferred-unit', 'mixed-date-formats', 'mixed-money-units', 'loan-chronology']) {
    assert.ok(codes.has(code), code);
  }
  assert.ok(!codes.has('revenue-outlier'));
  assert.ok(!codes.has('large-financial-change'));
  assert.equal(issues[0].code, 'inferred-unit');
  assert.equal(counts.all, issues.length);
  assert.equal(counts.all, counts.error + counts.warning + counts.info);
  assert.ok(issues.every(issue => issue.title && issue.message && issue.handling));
  assert.deepEqual(issues.find(i => i.code === 'revised-accounts').records.map(r => r.id).sort(), ['S1166', 'S1171']);
  assert.deepEqual(issues.find(i => i.code === 'loan-chronology').records.map(r => r.id).sort(), ['S1102', 'S1190']);
  const missing = issues.find(i => i.code === 'missing-accounts');
  assert.equal(missing.records.length, 0);
  assert.deepEqual(missing.related.map(r => r.id), ['S1129', 'S1171']);
  assert.ok(issues.find(i => i.code === 'mixed-date-formats').records.length > 1);
  assert.deepEqual(source, original);
});

test('quality view includes invalid and conflicting records and handles empty input', () => {
  const data = processFilings({ filings: [
    { id: 'A', form: 'Director joined', filed: '2020-01-01', name: 'One' },
    { id: 'A', form: 'Director joined', filed: '2020-02-01', name: 'One' },
    { id: 'B', form: 'Director left', filed: '31/02/2020', name: 'One' },
  ] });
  const view = buildQualityView(data);
  assert.equal(view.issues.find(i => i.code === 'conflicting-id').records.length, 2);
  assert.equal(view.issues.find(i => i.code === 'invalid-record').records[0].raw.filed, '31/02/2020');
  assert.deepEqual(buildQualityView(processFilings({ filings: [] })).counts, { all: 0, error: 0, warning: 0, info: 0 });
});

test('date conflicts involving invalid dates appear once in quality review', () => {
  const data = processFilings({ filings: [
    { id: 'A', form: 'Director joined', filed: '2020-01-01', name: 'One' },
    { id: 'A', form: 'Director joined', filed: '31/02/2020', name: 'One' },
  ] });
  const conflicts = buildQualityView(data).issues.filter(issue => issue.code === 'event-date-conflict');
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].records.length, 2);
});
