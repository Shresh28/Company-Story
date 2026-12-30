import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processFilings } from '../src/lib/processFilings.js';
import { buildTimelineView } from '../src/lib/timelineView.js';

const source = JSON.parse(readFileSync(new URL('../src/data/filings.json', import.meta.url), 'utf8'));

test('timeline orders company events and shows both sides of the loan date conflict', () => {
  const events = buildTimelineView(processFilings(source));
  assert.equal(events.length, 14);
  assert.equal(events[0].id, 'S1001');
  assert.deepEqual(events.map(e => e.filed), events.map(e => e.filed).sort());
  assert.equal(events.find(e => e.id === 'S1239').revenueInr, 89100000);
  assert.equal(events.find(e => e.id === 'S1239').profitInr, 7700000);
  for (const id of ['S1102', 'S1190']) {
    const warning = events.find(e => e.id === id).warnings.find(w => w.dateConflict);
    assert.deepEqual(warning.references.map(r => r.id).sort(), ['S1102', 'S1190']);
  }
});

test('undated and conflicting event records remain visible without affecting accepted events', () => {
  const result = processFilings({ filings: [
    { id: 'A', form: 'Director joined', filed: '2020-01-01', name: 'One' },
    { id: 'A', form: 'Director joined', filed: '2020-02-01', name: 'One' },
    { id: 'B', form: 'Director left', filed: '31/02/2020', name: 'One' },
    { id: 'C', form: 'Director joined', name: 'Two' },
  ] });
  const events = buildTimelineView(result);
  assert.deepEqual(events.map(e => e.id), ['A', 'A', 'B', 'C']);
  assert.equal(events[1].status, 'conflict');
  assert.ok(events[0].warnings.some(w => w.dateConflict));
  assert.equal(events[2].sourceDate, '31/02/2020');
  assert.equal(events[3].sourceDate, null);
  assert.equal(result.timeline.length, 1);
});

test('duplicate events are omitted from the timeline and source is preserved', () => {
  const record = { id: 'A', form: 'Director joined', filed: '2020-01-01', name: 'One' };
  const data = processFilings({ filings: [record, { ...record }] });
  assert.equal(buildTimelineView(data).length, 1);
  assert.equal(data.rows.length, 2);
  assert.equal(data.rows[1].status, 'duplicate');
});

test('conflicting dates are flagged even when one date is invalid', () => {
  const data = processFilings({ filings: [
    { id: 'A', form: 'Director joined', filed: '2020-01-01', name: 'One' },
    { id: 'A', form: 'Director joined', filed: '31/02/2020', name: 'One' },
  ] });
  const events = buildTimelineView(data);
  assert.ok(events.every(event => event.warnings.some(warning => warning.dateConflict)));
  assert.equal(events[1].sourceDate, '31/02/2020');
});
