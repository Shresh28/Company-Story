import React, { useState } from 'react';
import { filterFilingRows } from './lib/filingSearch.js';

const calendar = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : 'Date unavailable';

export default function FilingExplorer({ data }) {
  const [query, setQuery] = useState('');
  const [form, setForm] = useState('');
  const forms = [...new Set(data.rows.map(row => row.form).filter(Boolean))].sort();
  const rows = filterFilingRows(data.rows, query, form);
  return <section className="data-panel filing-explorer" aria-label="Filing explorer">
    <div className="filing-controls">
      <label>Search filings <input type="search" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="ID, year or source text"/></label>
      <label>Filing type <select value={form} onChange={event => setForm(event.target.value)}>
        <option value="">All types</option>{forms.map(type => <option key={type} value={type}>{type}</option>)}
      </select></label>
      {(query || form) && <button type="button" className="overview-link" onClick={() => { setQuery(''); setForm(''); }}>Clear filters</button>}
    </div>
    <p className="filing-count" aria-live="polite">Showing {rows.length} of {data.rows.length} records</p>
    {rows.length ? <div className="responsive-record-table filing-table">
      <table aria-label="Filing records"><thead><tr><th>ID</th><th>Form</th><th>Filed</th><th>Status</th><th>Source</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.index}>
          <td data-label="ID">{row.id ?? '—'}</td><td data-label="Form">{row.form ?? '—'}</td>
          <td data-label="Filed">{date(row.filed)}</td><td data-label="Status">{row.status}</td>
          <td data-label="Source"><details><summary>View original</summary><pre>{JSON.stringify(row.raw, null, 2)}</pre></details></td>
        </tr>)}</tbody>
      </table>
    </div> : <p>No {data.rows.length ? 'filings match these filters' : 'filing records available'}.</p>}
  </section>;
}
