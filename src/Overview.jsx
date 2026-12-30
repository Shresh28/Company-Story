import React from 'react';
import { formatInr as money } from './lib/display.js';
import { buildCompanyStory } from './lib/companyStory.js';
import { buildQualityView } from './lib/qualityView.js';

const calendar = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const count = new Intl.NumberFormat('en-IN');
const unavailable = 'Not available';
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : unavailable;
const number = value => value == null ? unavailable : count.format(value);

const icons = {
  revenue: <><path d="M3 19h18M5 15l5-5 4 3 6-8"/><path d="M15 5h5v5"/></>,
  profit: <><rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 9h7m-7 4h8m-8 3h4"/></>,
  people: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  capital: <><path d="M3 9l9-5 9 5H3Zm2 11h14M7 11v6m5-6v6m5-6v6"/></>,
  shares: <><path d="M12 3v9h9A9 9 0 1 1 12 3Z"/><path d="M15 3.5a8 8 0 0 1 5.5 5.5H15z"/></>,
  file: <><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 13h7m-7 4h5"/></>,
  event: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
};

function OverviewIcon({ name }) {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

function SummaryCard({ label, value, detail, icon }) {
  return <article className="overview-card">
    <div className="overview-card-icon"><OverviewIcon name={icon}/></div>
    <div className="overview-card-label">{label}</div>
    <div className="overview-card-value">{value}</div>
    <div className="overview-card-detail">{detail}</div>
  </article>;
}

function eventDetail(row) {
  if (row.form === 'Accounts') return (row.financialYear ? 'Financial year ' + row.financialYear : 'Accounts filed') +
    ' · Revenue ' + money(row.revenueInr) + ' · Profit ' + money(row.profitInr) +
    (row.unitInterpretation ? ' · Unit inferred' : '');
  if (row.form === 'Annual return') return row.shareholders == null ? 'Annual return filed'
    : number(row.shareholders) + ' shareholders · ' + (row.financialYear ?? 'Year unavailable');
  if (row.form === 'Share allotment') return number(row.shares) + ' shares · ' + money(row.raisedInr) + ' raised';
  if (row.form === 'Loan registered' || row.form === 'Loan repaid') return (row.lender ?? 'Lender unavailable') + ' · ' + money(row.amountInr);
  return row.name ?? (row.form === 'Incorporation' ? 'Company incorporated' : 'Company event');
}

export default function Overview({ data, onNavigate }) {
  const { incorporation, directors, latestFinancial, latestAnnualReturn, latestAllotment, recentEvents } = data.overview;
  const latestYear = latestFinancial?.financialYear;
  const story = buildCompanyStory(data);
  const { issues } = buildQualityView(data);
  const highlights = [
    { icon: 'capital', label: 'Initial capital', value: money(incorporation?.capitalInr) },
    { icon: 'people', label: 'Directors based on filings', value: directors?.length ? directors.join(', ') : unavailable },
    { icon: 'shares', label: 'Latest share allotment',
      value: latestAllotment ? number(latestAllotment.shares) + ' shares · ' + money(latestAllotment.raisedInr) : unavailable },
  ];
  return <div className="overview">
    {story.length > 0 && <section className="company-story" aria-labelledby="story-title">
      <div className="eyebrow">At a glance</div><h3 id="story-title">Company story</h3>
      <p>{story.join(' ')}</p>
    </section>}
    <div className="overview-cards">
      <SummaryCard label="Latest revenue" value={money(latestFinancial?.revenueInr)}
        detail={latestYear ? 'Financial year ' + latestYear : unavailable} icon="revenue"/>
      <SummaryCard label="Latest profit" value={money(latestFinancial?.profitInr)}
        detail={latestYear ? 'Financial year ' + latestYear : unavailable} icon="profit"/>
      <SummaryCard label="Shareholders" value={number(latestAnnualReturn?.shareholders)}
        detail={latestAnnualReturn?.financialYear ? 'Financial year ' + latestAnnualReturn.financialYear : unavailable} icon="people"/>
      <SummaryCard label="Incorporation date" value={date(incorporation?.filed)}
        detail={incorporation ? 'Company registration' : unavailable} icon="calendar"/>
    </div>
    <div className="overview-panels">
      <section className="overview-panel" aria-labelledby="highlights-title">
        <div className="overview-panel-heading"><div className="eyebrow">Company details</div>
          <h3 id="highlights-title">Company highlights</h3></div>
        <ul className="highlight-list">{highlights.map(item => <li className="highlight" key={item.label}>
          <div className="highlight-icon"><OverviewIcon name={item.icon}/></div>
          <div><span>{item.label}</span><strong>{item.value}</strong></div>
        </li>)}</ul>
      </section>
      <section className="overview-panel" aria-labelledby="recent-title">
        <div className="overview-panel-heading"><div className="eyebrow">Filing activity</div>
          <h3 id="recent-title">Recent events</h3>
          <p>Latest records by filing date.</p></div>
        {recentEvents.length ? <ol className="recent-list">{recentEvents.map(row => <li key={row.index}>
          <div className="recent-icon"><OverviewIcon name={row.form === 'Accounts' || row.form === 'Annual return' ? 'file' : 'event'}/></div>
          <div><div className="recent-title">{row.form}{row.revised ? ' · Revised' : ''}</div>
            <div className="recent-detail">{eventDetail(row)}</div>
            <time dateTime={row.filed ?? undefined}>{date(row.filed)}</time>
            {row.id && <div className="recent-detail">Filing {row.id}</div>}</div>
        </li>)}</ol> : <p className="overview-empty">No filing activity available.</p>}
        {onNavigate && <button className="overview-link" type="button" onClick={() => onNavigate('filings')}>View all filings <span aria-hidden="true">→</span></button>}
      </section>
    </div>
    {issues.length > 0 && <details className="data-panel quality-notes">
      <summary>Filing review notes ({issues.length})</summary>
      <ul className="data-list">{issues.map((issue, index) => (
        <li key={index}><strong>{issue.severity}</strong><span>{issue.message}</span></li>
      ))}</ul>
      {onNavigate && <button className="overview-link" type="button" onClick={() => onNavigate('quality')}>Open Data Quality <span aria-hidden="true">→</span></button>}
    </details>}
  </div>;
}
