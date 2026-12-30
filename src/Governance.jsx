import React from 'react';
import { buildGovernanceView } from './lib/governanceView.js';
import './governance.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const count = new Intl.NumberFormat('en-IN');
const calendar = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const money = value => value == null ? 'Not available' : currency.format(value);
const number = value => value == null ? 'Not available' : count.format(value);
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : 'Date unavailable';
const signed = value => value > 0 ? '+' + count.format(value) : count.format(value);

function Source({ row }) {
  return <div className="governance-source">
    <span>{date(row.filed)}</span><span>Filing {row.id ?? 'unavailable'}</span>
    <details><summary>Original record</summary><pre>{JSON.stringify(row.raw, null, 2)}</pre></details>
    {row.status && row.status !== 'included' && <strong className="governance-review">Record needs review · {row.status}</strong>}
  </div>;
}

function ManagementEvent({ row }) {
  const title = row.form === 'Incorporation' ? 'Initial directors' : row.form;
  const names = row.form === 'Incorporation' ? row.directors?.join(', ') : row.name;
  return <li className="governance-entry"><div className="governance-dot" aria-hidden="true"/>
    <div><h4>{title}</h4><p>{names || 'Director names unavailable'}</p><Source row={row}/>
      {row.warnings.map(w => <p className="governance-review" key={w.code + w.message}>{w.message}</p>)}
    </div>
  </li>;
}

export default function Governance({ data }) {
  const { management, allotments, history, latestReturn, latestAllotment, directors } = buildGovernanceView(data);
  const maxCount = Math.max(1, ...history.map(row => row.shareholders));
  return <div className="governance">
    <div className="governance-summary">
      <article className="overview-card"><div className="overview-card-label">Latest reported shareholders</div>
        <div className="overview-card-value">{number(latestReturn?.shareholders)}</div>
        <div className="overview-card-detail">{latestReturn ? 'Financial year ' + latestReturn.financialYear : 'No annual return available'}</div></article>
      <article className="overview-card"><div className="overview-card-label">Directors based on filings</div>
        <div className="overview-card-value">{management.some(r => r.status === 'included') ? (directors.join(', ') || 'None recorded as active') : 'Not available'}</div>
        <div className="overview-card-detail">Based on recorded appointments and departures</div></article>
      <article className="overview-card"><div className="overview-card-label">Latest share allotment</div>
        <div className="overview-card-value">{latestAllotment ? number(latestAllotment.shares) + ' shares' : 'Not available'}</div>
        <div className="overview-card-detail">{latestAllotment ? money(latestAllotment.raisedInr) + ' raised' : 'No accepted allotment available'}</div></article>
    </div>
    <section className="governance-panel" aria-labelledby="management-title">
      <div className="eyebrow">Management</div><h3 id="management-title">Director history</h3>
      <p>Initial directors and recorded appointments or departures, in filing date order.</p>
      {management.length ? <ol className="governance-list">{management.map(row => <ManagementEvent key={row.index} row={row}/>)}</ol>
        : <p className="governance-empty">No director records available.</p>}
    </section>
    <section className="governance-panel" aria-labelledby="shareholders-title">
      <div className="eyebrow">Ownership</div><h3 id="shareholders-title">Shareholder counts</h3>
      <p>Annual returns are available only for the years present in the source data. Counts do not identify individual holdings.</p>
      {history.length ? <ul className="shareholder-history">{history.map(row => <li key={row.year}>
        <div className="shareholder-heading"><strong>{row.financialYear}</strong><span>{number(row.shareholders)} shareholders</span></div>
        <div className="count-track" aria-hidden="true"><div style={{ width: (row.shareholders / maxCount * 100) + '%' }}/></div>
        <div className="count-change">{row.change == null ? 'First reported count'
          : (row.change === 0 ? 'No change' : signed(row.change) + ' compared with ' + row.previousYear) +
            (row.gap ? ' · intervening years unavailable' : '')}</div>
        <Source row={row}/>
        {row.alternatives.length > 0 && <div className="governance-review">Multiple returns for this year. Latest filing shown.
          <ul>{row.alternatives.map(other => <li key={other.index}><Source row={other}/></li>)}</ul></div>}
      </li>)}</ul> : <p className="governance-empty">No valid annual return counts available.</p>}
    </section>
    <section className="governance-panel" aria-labelledby="allotments-title">
      <div className="eyebrow">Share capital</div><h3 id="allotments-title">Share allotments</h3>
      <p>Shares issued and funds raised as reported in each filing.</p>
      {allotments.length ? <ul className="governance-list">{allotments.map(row => <li key={row.index} className="allotment-entry">
        <strong>{number(row.shares)} shares</strong><span>{money(row.raisedInr)} raised</span>
        <Source row={row}/>
        {row.warnings.map(w => <p className="governance-review" key={w.code + w.message}>{w.message}</p>)}
      </li>)}</ul> : <p className="governance-empty">No share allotments available.</p>}
    </section>
  </div>;
}
