import React, { useState } from 'react';
import { dashboardData } from './data/dashboardData.js';
import DashboardPreview from './DashboardPreview.jsx';

const sections = [
  { id: 'overview', title: 'Company Overview', short: 'Overview', description: 'A snapshot of the company and its filing history.', icon: 'overview' },
  { id: 'financials', title: 'Financial Performance', short: 'Financials', description: 'Annual accounts in INR, with margins and year-on-year revenue changes.', icon: 'chart' },
  { id: 'timeline', title: 'Company Timeline', short: 'Timeline', description: 'Key company events and their original filing references.', icon: 'timeline' },
  { id: 'governance', title: 'Governance', short: 'Governance', description: 'Recorded changes in management and shareholding.', icon: 'people' },
  { id: 'ownership', title: 'Ownership & Funding', short: 'Funding', description: 'Reported shareholder counts and funding events.', icon: 'funding' },
  { id: 'filings', title: 'Filing Explorer', short: 'Filings', description: 'All source records and their processing status.', icon: 'file' },
  { id: 'quality', title: 'Data Quality', short: 'Quality', description: 'Review source issues, processing decisions and affected filings.', icon: 'quality' },
];

const paths = {
  quality: <><path d="M12 3l8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/></>,
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  chart: <><path d="M4 4v16h16"/><path d="m7 15 4-5 4 3 5-7"/></>,
  timeline: <><circle cx="7" cy="5" r="2"/><circle cx="7" cy="19" r="2"/><path d="M7 7v10M12 5h8M12 19h8M12 12h6"/></>,
  funding: <><path d="M3 9 12 4l9 5H3Zm2 11h14M7 10v7m5-7v7m5-7v7"/></>,
  people: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/></>,
  file: <><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 13h7m-7 4h7"/></>,
  building: <><path d="M4 21h16M6 21V5l9-3v19m0-13h4v13M9 8h3m-3 4h3m-3 4h3"/></>,
};

function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App({ data = dashboardData }) {
  const [active, setActive] = useState('overview');
  const section = sections.find(item => item.id === active);
  const navigate = id => {
    if (!sections.some(item => item.id === id)) return;
    setActive(id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  return (
    <div className="app">
      <header className="company-header">
        <div className="header-inner">
          <div className="brand-mark"><Icon name="building" size={30}/></div>
          <div className="company-heading">
            <div className="eyebrow header-label">Company Story</div>
            <h1>{data.company ?? 'Company name unavailable'}</h1>
          </div>
          <span className="header-badge">Company dashboard</span>
        </div>
      </header>
      <div className="workspace">
        <nav className="navigation" aria-label="Dashboard sections">
          <div className="nav-label">Dashboard</div>
          <div className="nav-items">
            {sections.map(item => (
              <button key={item.id} type="button" className={active === item.id ? 'nav-item selected' : 'nav-item'} aria-label={item.title} aria-current={active === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}>
                <Icon name={item.icon}/><span className="nav-full">{item.title}</span><span className="nav-short">{item.short}</span>
              </button>
            ))}
          </div>
        </nav>
        <main className="main-content">
          <div className="section-heading">
            <div className="eyebrow">Company dashboard</div>
            <h2>{section.title}</h2>
            <p>{section.description}</p>
          </div>
          <section className="section-content" aria-label={section.title + ' content'}>
            <DashboardPreview section={active} data={data} onNavigate={navigate}/>
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
