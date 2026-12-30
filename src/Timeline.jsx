import React from 'react';
import { buildTimelineView } from './lib/timelineView.js';
import { formatInr as money } from './lib/display.js';
import './timeline.css';

const count = new Intl.NumberFormat('en-IN');
const calendar = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : 'Date unavailable';

const titles = {
  'Incorporation': 'Company incorporated',
  'Director joined': 'Director joined',
  'Director left': 'Director left',
  'Share allotment': 'Shares allotted',
  'Loan registered': 'Loan registered',
  'Loan repaid': 'Loan repaid',
  'Accounts': 'Annual accounts',
};

function description(row) {
  switch (row.form) {
    case 'Accounts':
      return 'Financial year ' + (row.financialYear ?? 'unavailable') + '. Revenue ' + money(row.revenueInr) +
        ' and profit ' + money(row.profitInr) + (row.unitInterpretation ? ' using the inferred crore unit.' : '.');
    case 'Incorporation':
      return 'Initial capital of ' + money(row.capitalInr) +
        (row.directors?.length ? '. Initial directors were ' + row.directors.join(', ') + '.' : '. Initial directors unavailable.');
    case 'Director joined':
      return (row.name || 'An unnamed director') + ' joined the company.';
    case 'Director left':
      return (row.name || 'An unnamed director') + ' left the company.';
    case 'Share allotment':
      return (row.shares == null ? 'An unavailable number of' : count.format(row.shares)) +
        ' shares allotted, with ' + money(row.raisedInr) + ' raised.';
    case 'Loan registered':
      return 'Loan registered with ' + (row.lender || 'an unavailable lender') + ' for ' + money(row.amountInr) + '.';
    case 'Loan repaid':
      return 'Repayment of ' + money(row.amountInr) + ' to ' + (row.lender || 'an unavailable lender') + ' was filed.';
    default:
      return 'Event details unavailable.';
  }
}

function EventIcon({ form }) {
  const path = form === 'Incorporation' ? <><path d="M4 21h16M6 21V5l9-3v19m0-13h4v13M9 8h3m-3 4h3m-3 4h3"/></>
    : form.startsWith('Director') ? <><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>
    : form === 'Share allotment' ? <><path d="M12 3v9h9A9 9 0 1 1 12 3Z"/><path d="M15 3.5a8 8 0 0 1 5.5 5.5H15z"/></>
    : <><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4m12-4v4"/></>;
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>;
}

export default function Timeline({ data }) {
  const events = buildTimelineView(data);
  return <div className="company-timeline">
    <div className="timeline-intro">
      <div><div className="eyebrow">Company history</div><h3>Key events</h3></div>
      <span>{events.length} {events.length === 1 ? 'event' : 'events'}</span>
    </div>
    <p className="timeline-help">Dates are filing dates. Events with unavailable dates appear at the end.</p>
    {events.length ? <ol className="timeline-events">{events.map(row => <li key={row.index} className="timeline-event">
      <div className="timeline-date">{row.filed
        ? <time dateTime={row.filed}>{date(row.filed)}</time> : <span>Date unavailable</span>}</div>
      <div className="timeline-marker"><EventIcon form={row.form}/></div>
      <article className="timeline-card">
        <div className="timeline-card-heading"><h4>{titles[row.form] ?? row.form}</h4>
          <span className="timeline-reference">Filing {row.id ?? 'unavailable'}</span></div>
        <p>{description(row)}</p>
        {!row.filed && <p className="timeline-source-date">Source date {row.sourceDate ? '· ' + row.sourceDate : 'unavailable'}</p>}
        {row.warnings.map(warning => <div className="timeline-warning" key={warning.code + warning.message}>
          <strong>{warning.dateConflict ? 'Date conflict' : warning.code === 'invalid-record' ? 'Record needs review' : 'Filing conflict'}</strong>
          <p>{warning.message}</p>
          {warning.dateConflict && <ul>{warning.references.map(ref => <li key={ref.index}>
            {ref.id ?? 'Filing unavailable'} · {ref.sourceDate ?? 'Source date unavailable'}
          </li>)}</ul>}
        </div>)}
        <details className="timeline-source"><summary>View original record</summary><pre>{JSON.stringify(row.raw, null, 2)}</pre></details>
      </article>
    </li>)}</ol> : <div className="data-panel">No company events are available.</div>}
  </div>;
}
