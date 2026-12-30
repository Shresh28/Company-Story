import React from 'react';
import Overview from './Overview.jsx';
import Financials from './Financials.jsx';
import Timeline from './Timeline.jsx';
import Governance from './Governance.jsx';
import DataQuality from './DataQuality.jsx';
import FilingExplorer from './FilingExplorer.jsx';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const money = value => value == null ? '—' : inr.format(value);
const date = value => value ? dateFormat.format(new Date(value + 'T00:00:00Z')) : '—';
function EventList({ rows }) {
  return <ul className="data-list">{rows.map(row => (
    <li key={row.index}><strong>{row.form}</strong><span>{date(row.filed)} · {row.id}</span>
      <span>{row.name ?? row.lender ?? (row.shares != null ? row.shares + ' shares' : '')}
        {row.amountInr != null ? ' · ' + money(row.amountInr) : ''}
        {row.raisedInr != null ? ' · ' + money(row.raisedInr) + ' raised' : ''}</span>
    </li>
  ))}</ul>;
}

export default function DashboardPreview({ section, data, onNavigate }) {
  if (section === 'overview') {
    return <Overview data={data} onNavigate={onNavigate}/>;
  }
  if (section === 'financials') return <Financials data={data}/>;
  if (section === 'timeline') return <Timeline data={data}/>;
  if (section === 'governance') return <Governance data={data}/>;
  if (section === 'quality') return <DataQuality data={data}/>;
  if (section === 'ownership') return <div className="data-panel">
    <h3>Shareholder counts</h3>
    {data.returns.length ? <ul className="data-list">{data.returns.map(row => <li key={row.index}>
      <strong>{row.financialYear}</strong><span>{row.shareholders} shareholders</span>
    </li>)}</ul> : <p>No valid shareholder counts available.</p>}
    <h3>Funding events</h3>{data.funding.length ? <EventList rows={data.funding}/> : <p>No funding events available.</p>}
  </div>;
  return <FilingExplorer data={data}/>;
}
