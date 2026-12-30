import React, { useState } from 'react';
import { buildQualityView } from './lib/qualityView.js';
import './quality.css';

const calendar = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : 'Date unavailable';
const labels = { all: 'All issues', error: 'Errors', warning: 'Warnings', info: 'Information' };

function RecordDetails({ row }) {
  return <details className="quality-record">
    <summary>{row.id ?? 'Filing unavailable'} · record {row.index + 1} <span>{row.form ?? 'Unknown form'}</span></summary>
    <div className="quality-record-meta">{date(row.filed)} · {row.status}</div>
    <pre>{JSON.stringify(row.raw, null, 2)}</pre>
  </details>;
}

function IssueCard({ issue }) {
  const interpreted = issue.code === 'inferred-unit' ? issue.records[0] : null;
  return <article className={'quality-issue ' + issue.severity}>
    <div className="quality-issue-heading"><h4>{issue.title}</h4>
      <span className={'quality-badge ' + issue.severity}>{labels[issue.severity] ?? issue.severity}</span></div>
    <div className="quality-explanation"><strong>Problem</strong><p>{issue.message}</p></div>
    <div className="quality-explanation"><strong>Handling</strong><p>{issue.handling}</p></div>
    {interpreted && <div className="quality-explanation"><strong>Source and interpretation</strong>
      <p>Source · ₹{interpreted.raw.revenue} lakh revenue, ₹{interpreted.raw.profit} lakh profit.</p>
      <p>Dashboard · ₹{interpreted.revenueInr / 100000} lakh revenue, ₹{interpreted.profitInr / 100000} lakh profit (inferred).</p>
    </div>}
    <div className="quality-references">
      <strong>Affected filings</strong>
      {issue.records.length ? issue.records.map(row => <RecordDetails key={row.index} row={row}/>)
        : <p>No filing available for this issue.</p>}
      {issue.related.length > 0 && <><strong className="quality-related-title">Adjacent filings for context</strong>
        {issue.related.map(row => <RecordDetails key={row.index} row={row}/>)}</>}
    </div>
  </article>;
}

export default function DataQuality({ data }) {
  const { issues, counts } = buildQualityView(data);
  const [filter, setFilter] = useState('all');
  const visible = filter === 'all' ? issues : issues.filter(issue => issue.severity === filter);
  return <div className="quality-view">
    <div className="quality-summary" aria-label="Issue counts">
      {['all', 'error', 'warning', 'info'].map(key => <div className="overview-card" key={key}>
        <div className="overview-card-label">{labels[key]}</div><div className="overview-card-value">{counts[key]}</div>
      </div>)}
    </div>
    <section className="quality-panel" aria-labelledby="quality-issues-title">
      <div className="eyebrow">Filing review</div><h3 id="quality-issues-title">Data issues</h3>
      <p>Processing decisions are listed alongside the original source records. Values in the source file remain unchanged.</p>
      <div className="quality-filters" aria-label="Filter issues by severity">
        {['all', 'error', 'warning', 'info'].map(key => <button type="button" key={key}
          aria-pressed={filter === key} onClick={() => setFilter(key)}>{labels[key]}</button>)}
      </div>
      {visible.length ? <div className="quality-issues">{visible.map(issue => <IssueCard key={issue.key} issue={issue}/>)}</div>
        : <p className="quality-empty">No issues in this category.</p>}
    </section>
  </div>;
}
