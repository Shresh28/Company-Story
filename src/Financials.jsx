import React, { useEffect, useId, useRef, useState } from 'react';
import { buildFinancialView, chartDomain, lineSegments, CRORE, LARGE_CHANGE_PCT } from './lib/financialView.js';
import './financials.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });
const calendar = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const money = value => value == null ? 'Not available' : currency.format(value);
const percent = value => value == null ? 'Not available' : value.toFixed(1) + '%';
const date = value => value ? calendar.format(new Date(value + 'T00:00:00Z')) : 'Not available';

function flagsFor(row) {
  return [
    row.missing && 'Missing accounts',
    row.loss && 'Loss',
    row.outlier && 'Revenue outlier',
    row.largeChange && 'Large revenue change',
    row.largeProfitChange && 'Large profit change',
    row.growthNeedsReview && 'Revenue growth needs review',
    row.revised && 'Revised',
  ].filter(Boolean);
}

function TrendChart({ rows, field, title, selected, onSelect, color }) {
  const container = useRef(null);
  const svg = useRef(null);
  const [width, setWidth] = useState(500);
  const id = useId();
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => setWidth(Math.max(220, Math.round(element.getBoundingClientRect().width)));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const values = rows.map(row => row[field] == null ? null : row[field] / CRORE);
  const domain = chartDomain(values);
  const left = 51, right = width - 15, top = 15, bottom = 185;
  const x = index => rows.length <= 1 ? (left + right) / 2 : left + index * (right - left) / (rows.length - 1);
  const y = value => bottom - (value - domain.min) / (domain.max - domain.min) * (bottom - top);
  const segments = lineSegments(values, x, y);
  const skip = Math.max(1, Math.ceil((rows.length - 1) * 43 / Math.max(1, right - left)));
  const labelIndexes = rows.map((_, i) => i).filter(i => i % skip === 0 && (i === rows.length - 1 || rows.length - 1 - i >= skip));
  if (rows.length && !labelIndexes.includes(rows.length - 1)) labelIndexes.push(rows.length - 1);
  const active = rows[selected];
  const moveFocus = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    const available = values.map((v, i) => v === null ? -1 : i).filter(i => i !== -1);
    let next = index;
    if (event.key === 'Home') next = available[0];
    if (event.key === 'End') next = available.at(-1);
    if (event.key === 'ArrowLeft') next = available.filter(i => i < index).at(-1) ?? index;
    if (event.key === 'ArrowRight') next = available.find(i => i > index) ?? index;
    if (next != null) {
      onSelect(next);
      svg.current?.querySelector('[data-point="' + next + '"]')?.focus();
    }
  };
  return <section className="financial-chart" aria-labelledby={id + '-heading'}>
    <div className="chart-heading">
      <div><div className="eyebrow">Annual trend</div><h3 id={id + '-heading'}>{title}</h3></div>
      <span className="chart-unit">INR crore</span>
    </div>
    <div className="chart-selection"><strong>{money(active?.[field])}</strong><span>{active?.financialYear ?? 'No year selected'}</span></div>
    <div ref={container} className="chart-canvas">
      {segments.length ? <svg ref={svg} viewBox={'0 0 ' + width + ' 216'} width="100%" role="group" aria-label={title + ' chart. Select a point or use arrow keys.'}>
        {domain.ticks.map(tick => <g key={tick}>
          <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? 'chart-zero' : 'chart-grid'}/>
          <text x={left - 7} y={y(tick) + 4} textAnchor="end" className="chart-label">{compact.format(tick)}</text>
        </g>)}
        {selected < rows.length && <line x1={x(selected)} x2={x(selected)} y1={top} y2={bottom} className="chart-guide"/>}
        {segments.map((segment, i) => <polyline key={i} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"
          points={segment.map(p => p.x + ',' + p.y).join(' ')}/>)}
        {segments.flat().map(point => {
          const row = rows[point.index];
          const warning = field === 'profitInr' && row.loss ? 'Loss' : field === 'revenueInr' && row.outlier ? 'Revenue outlier' : '';
          return <g key={point.index} data-point={point.index} tabIndex={0} role="button"
            aria-label={row.financialYear + ', ' + money(row[field]) + (warning ? ', ' + warning : '')}
            aria-pressed={selected === point.index} className="chart-point"
            onMouseEnter={() => onSelect(point.index)} onFocus={() => onSelect(point.index)}
            onClick={() => onSelect(point.index)} onKeyDown={event => moveFocus(event, point.index)}>
            <circle cx={point.x} cy={point.y} r="11" fill="transparent"/>
            {selected === point.index && <circle cx={point.x} cy={point.y} r="8" fill={color} opacity=".18"/>}
            <circle cx={point.x} cy={point.y} r={selected === point.index ? 5 : 3.5}
              fill={warning ? (row.loss && field === 'profitInr' ? '#b04438' : '#ad681b') : color} stroke="#fff" strokeWidth="1.4"/>
          </g>;
        })}
        {labelIndexes.map(index => <text key={index} x={x(index)} y="207" textAnchor="middle" className="chart-label">
          {String(rows[index].year).slice(2) + '–' + rows[index].financialYear.slice(-2)}
        </text>)}
      </svg> : <p className="chart-empty">No values available to plot.</p>}
    </div>
  </section>;
}

export default function Financials({ data }) {
  const rows = buildFinancialView(data);
  const [selected, setSelected] = useState(() => Math.max(0, rows.findLastIndex(row => !row.missing)));
  const active = rows[selected];
  const reviewRows = rows.filter(row => row.missing || row.outlier);
  return <div className="financials">
    {!rows.length ? <div className="data-panel">No financial accounts are available.</div> : <>
      <div className="financial-charts">
        <TrendChart rows={rows} field="revenueInr" title="Revenue" selected={selected} onSelect={setSelected} color="#327551"/>
        <TrendChart rows={rows} field="profitInr" title="Profit" selected={selected} onSelect={setSelected} color="#46778b"/>
      </div>
      <p className="chart-help">Select a point or a financial year to inspect its filing. Gaps indicate missing accounts. Each chart uses its own scale. <span className="legend-loss">Red</span> marks losses and <span className="legend-warning">amber</span> marks revenue outliers.</p>
      {reviewRows.length > 0 && <aside className="financial-notice" aria-label="Financial data warnings">
        <strong>Data to review</strong>
        <ul>{reviewRows.map(row => <li key={row.year}>{row.financialYear} · {row.missing
          ? 'No accounts available.' : 'Unusual revenue. Verify the source amount and unit.'}</li>)}</ul>
      </aside>}
      <section className="financial-detail" aria-label="Selected financial year">
        <div className="financial-detail-heading"><div><div className="eyebrow">Filing details</div><h3>Selected year</h3></div>
          <label>Financial year <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
            {rows.map((row, index) => <option key={row.year} value={index}>{row.financialYear}{row.missing ? ' · Missing' : ''}</option>)}
          </select></label>
        </div>
        {active && <>
          <div className="financial-detail-grid">
            <div><span>Profit margin</span><strong>{percent(active.marginPct)}</strong></div>
            <div><span>Revenue growth</span><strong>{percent(active.revenueChangePct)}</strong></div>
            <div><span>Profit growth</span><strong>{percent(active.profitChangePct)}</strong></div>
            <div><span>Filing reference</span><strong>{active.filingId ?? 'Not available'}</strong></div>
            <div><span>Filed</span><strong>{date(active.filed)}</strong></div>
          </div>
          <div className="financial-flags">{flagsFor(active).map(flag => <span key={flag} className={'financial-flag ' + (flag === 'Loss' ? 'loss' : flag === 'Revised' ? 'revised' : 'warning')}>{flag}</span>)}</div>
          {active.growthNeedsReview && <p className="growth-caution">Revenue growth uses a year with unusual reported revenue. Verify the filing amounts before interpreting the change.</p>}
        </>}
      </section>
      <section className="financial-records">
        <h3>Annual financials</h3>
        <p>Growth compares consecutive years. Profit growth is unavailable when prior profit is zero or negative. Changes of {LARGE_CHANGE_PCT}% or more are marked for context. Growth involving a revenue outlier needs review.</p>
        <div className="financial-table responsive-record-table">
          <table aria-label="Annual financials"><thead><tr><th>Financial year</th><th>Revenue</th><th>Profit</th><th>Margin</th><th>Revenue growth</th><th>Profit growth</th><th>Filing</th><th>Notes</th></tr></thead>
            <tbody>{rows.map((row, index) => <tr key={row.year} className={selected === index ? 'selected-financial-row' : ''}>
              <th scope="row"><button type="button" className="year-button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{row.financialYear}</button></th>
              <td data-label="Revenue">{money(row.revenueInr)}</td><td data-label="Profit" className={row.loss ? 'loss-value' : ''}>{money(row.profitInr)}</td>
              <td data-label="Margin">{percent(row.marginPct)}</td><td data-label="Revenue growth">{percent(row.revenueChangePct)}</td><td data-label="Profit growth">{percent(row.profitChangePct)}</td>
              <td data-label="Filing">{row.filingId ?? 'Not available'}{row.filed && <small>{date(row.filed)}</small>}</td>
              <td data-label="Notes"><div className="financial-flags">{flagsFor(row).map(flag => <span key={flag} className={'financial-flag ' + (flag === 'Loss' ? 'loss' : flag === 'Revised' ? 'revised' : 'warning')}>{flag}</span>)}</div></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
    </>}
  </div>;
}
