const UNIT_FACTORS = { rupees: 1, lakhs: 100_000, crores: 10_000_000 };
// Match the identified source record and values only.
function inferredUnit(raw) {
  return raw.id === 'S1239' && raw.form === 'Accounts' && raw.financial_year === '2023-24' &&
    raw.unit === 'lakhs' && raw.revenue === 8.91 && raw.profit === 0.77 ? 'crores' : null;
}
const FORMS = new Set([
  'Incorporation', 'Accounts', 'Annual return', 'Share allotment',
  'Loan registered', 'Loan repaid', 'Director joined', 'Director left',
]);
const EVENT_FORMS = new Set([
  'Incorporation', 'Share allotment', 'Loan registered', 'Loan repaid',
  'Director joined', 'Director left',
]);

// Return an ISO calendar date, rejecting rollover dates such as 31/02/2020.
export function normalizeDate(value) {
  if (typeof value !== 'string') return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  const local = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!iso && !local) return null;
  const [year, month, day] = iso ? iso.slice(1).map(Number)
    : [Number(local[3]), Number(local[2]), Number(local[1])];
  if (year < 1000) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

export function financialYearStart(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1000 && (year + 1) % 100 === Number(match[2]) ? year : null;
}

export function normalizeMoney(value, unit = 'rupees') {
  if (typeof value !== 'number' || !Number.isFinite(value) ||
      typeof unit !== 'string' || !Object.hasOwn(UNIT_FACTORS, unit)) return null;
  const rupees = value * UNIT_FACTORS[unit];
  const rounded = Math.round(rupees);
  // The dataset uses whole rupees. Reject fractional rupees and unsafe values.
  if (!Number.isSafeInteger(rounded) || Math.abs(rupees - rounded) > 0.000001) return null;
  return rounded;
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableValue(value[key])]));
  }
  return value;
}

function fingerprint(raw, date) {
  return JSON.stringify(stableValue({ ...raw, filed: date ?? raw.filed }));
}

function percentChange(current, previous) {
  return previous === null || previous === 0 ? null : (current - previous) / Math.abs(previous) * 100;
}

function yearLabel(year) {
  return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
}

/**
 * Build dashboard views from JSON. Every row retains an independent copy of its
 * original record. Only included rows contribute to derived views.
 */
export function processFilings(input) {
  if (!input || !Array.isArray(input.filings)) {
    throw new TypeError('Expected an object with a filings array.');
  }
  const issues = [];
  const textValue = value => typeof value === 'string' && value.trim() ? value : null;
  const countValue = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  const addIssue = (code, severity, message, recordIndexes = [], details = {}) => {
    issues.push({ code, severity, message, recordIndexes, ...details });
  };
  const rows = input.filings.map((source, index) => {
    const raw = structuredClone(source);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      addIssue('invalid-record', 'error', `Record ${index + 1} is not an object.`, [index]);
      return { index, raw, status: 'invalid', filed: null };
    }
    const filed = normalizeDate(raw.filed);
    const year = financialYearStart(raw.financial_year);
    const row = {
      index, raw, id: textValue(raw.id), form: textValue(raw.form), filed,
      financialYear: year === null ? null : yearLabel(year), year,
      status: 'included',
      revenueInr: null, profitInr: null,
      capitalInr: normalizeMoney(raw.capital_inr),
      raisedInr: normalizeMoney(raw.raised_inr),
      amountInr: normalizeMoney(raw.amount_inr),
      shares: countValue(raw.shares), shareholders: countValue(raw.shareholders),
      directors: Array.isArray(raw.directors) ? raw.directors.map(textValue).filter(Boolean) : [],
      name: textValue(raw.name), lender: textValue(raw.lender),
      revised: typeof raw.note === 'string' && /^revised$/i.test(raw.note.trim()),
    };
    const invalid = message => {
      row.status = 'invalid';
      addIssue('invalid-record', 'error', message, [index]);
    };
    const reference = row.id ?? 'Record ' + (index + 1);
    if (typeof raw.id !== 'string' || !raw.id.trim() || !FORMS.has(raw.form) || !filed) {
      invalid(`Record ${index + 1} has a missing or invalid ID, form or filing date.`);
    }
    if (raw.form === 'Accounts') {
      const correctedUnit = inferredUnit(raw);
      const effectiveUnit = correctedUnit ?? raw.unit ?? null;
      row.revenueInr = normalizeMoney(raw.revenue, effectiveUnit);
      row.profitInr = normalizeMoney(raw.profit, effectiveUnit);
      if (correctedUnit) {
        row.unitInterpretation = { sourceUnit: raw.unit, interpretedUnit: correctedUnit };
        addIssue('inferred-unit', 'warning',
          'S1239 reports 8.91 revenue and 0.77 profit in lakhs. The surrounding years suggest crores may be intended. This interpretation is inferred and needs verification.',
          [index]);
      }
      if (year === null || row.revenueInr === null || row.profitInr === null || row.revenueInr < 0) {
        invalid(`${reference}: accounts need a valid year, unit, nonnegative revenue and profit amount.`);
      }
    }
    const moneyField = { Incorporation: 'capitalInr', 'Share allotment': 'raisedInr',
      'Loan registered': 'amountInr', 'Loan repaid': 'amountInr' }[FORMS.has(row.form) ? row.form : ''];
    if (moneyField && (row[moneyField] === null || row[moneyField] < 0)) {
      invalid(`${reference}: missing or invalid INR amount.`);
    }
    const countField = { 'Share allotment': 'shares', 'Annual return': 'shareholders' }[FORMS.has(row.form) ? row.form : ''];
    if (countField && (!Number.isSafeInteger(row[countField]) || row[countField] < 0)) {
      invalid(`${reference}: invalid ${countField} count.`);
    }
    if (raw.form === 'Annual return' && year === null) invalid(`${reference}: invalid financial year.`);
    if (['Director joined', 'Director left'].includes(raw.form) &&
        !row.name) invalid(`${reference}: missing director name.`);
    if (['Loan registered', 'Loan repaid'].includes(raw.form) &&
        !row.lender) invalid(`${reference}: missing lender.`);
    if (raw.form === 'Incorporation' &&
        (!row.directors.length || row.directors.length !== raw.directors?.length)) {
      invalid(`${reference}: invalid initial directors.`);
    }
    return row;
  });

  const ids = new Map();
  for (const row of rows) {
    if (row.status !== 'included') continue;
    const previous = ids.get(row.id);
    if (!previous) {
      ids.set(row.id, row);
    } else if (fingerprint(previous.raw, previous.filed) === fingerprint(row.raw, row.filed)) {
      row.status = 'duplicate';
      addIssue('duplicate-id', 'warning', `${row.id} repeats the same filing.`, [previous.index, row.index]);
    } else {
      row.status = 'conflict';
      addIssue('conflicting-id', 'error', `${row.id} has conflicting records. The first valid record is retained.`, [previous.index, row.index]);
    }
  }

  const accountsByYear = new Map();
  for (const row of rows.filter(r => r.status === 'included' && r.form === 'Accounts')) {
    if (!accountsByYear.has(row.year)) accountsByYear.set(row.year, []);
    accountsByYear.get(row.year).push(row);
  }
  for (const [year, candidates] of accountsByYear) {
    if (candidates.length < 2) continue;
    const ordered = [...candidates].sort((a, b) =>
      Number(b.revised) - Number(a.revised) || b.filed.localeCompare(a.filed) || a.index - b.index);
    const winner = ordered[0];
    if (!winner.revised || ordered.filter(r => r.revised).length > 1) {
      addIssue('ambiguous-accounts', 'warning', `Multiple accounts for ${yearLabel(year)}. The latest eligible filing is used provisionally.`, candidates.map(r => r.index));
    }
    for (const row of ordered.slice(1)) {
      row.status = 'superseded';
      addIssue('superseded-accounts', 'info', `${row.id} is superseded by ${winner.id}.`, [row.index, winner.index]);
    }
  }

  const included = rows.filter(r => r.status === 'included');
  const accounts = included.filter(r => r.form === 'Accounts').sort((a, b) => a.year - b.year);
  for (const row of accounts.filter(r => r.revised)) {
    addIssue('revised-accounts', 'info', `${row.id} is marked revised for ${row.financialYear}.`, [row.index]);
  }
  const accountsMap = new Map(accounts.map(r => [r.year, r]));
  const financials = [];
  if (accounts.length) {
    const first = accounts[0].year;
    const last = accounts[accounts.length - 1].year;
    for (let year = first; year <= last; year++) {
      const row = accountsMap.get(year);
      if (!row) {
        financials.push({ year, financialYear: yearLabel(year), missing: true,
          filingId: null, revenueInr: null, profitInr: null, marginPct: null, revenueChangePct: null });
        addIssue('missing-accounts', 'warning', `No accounts are available for ${yearLabel(year)}.`, [], { year });
        continue;
      }
      const previous = accountsMap.get(year - 1);
      financials.push({
        year, financialYear: yearLabel(year), missing: false, filingId: row.id,
        unitInterpretation: row.unitInterpretation ?? null,
        revenueInr: row.revenueInr, profitInr: row.profitInr,
        marginPct: row.revenueInr === 0 ? null : row.profitInr / row.revenueInr * 100,
        revenueChangePct: previous ? percentChange(row.revenueInr, previous.revenueInr) : null,
      });
    }
  }

  const chronological = (a, b) => a.filed.localeCompare(b.filed) || a.index - b.index;
  const timeline = included.filter(r => EVENT_FORMS.has(r.form)).sort(chronological);
  const returns = included.filter(r => r.form === 'Annual return')
    .sort((a, b) => a.year - b.year || chronological(a, b));
  const funding = timeline.filter(r => ['Share allotment', 'Loan registered', 'Loan repaid'].includes(r.form));
  for (const repayment of funding.filter(r => r.form === 'Loan repaid')) {
    const matches = funding.filter(r => r.form === 'Loan registered' &&
      r.lender === repayment.lender && r.amountInr === repayment.amountInr);
    if (matches.length === 1 && repayment.filed < matches[0].filed) {
      addIssue('loan-chronology', 'warning',
        `${repayment.id} predates the matching loan registration ${matches[0].id}. Verify the dates or loan identity.`,
        [repayment.index, matches[0].index]);
    }
  }
  const directors = new Set();
  for (const row of timeline) {
    if (row.form === 'Incorporation') row.directors.forEach(name => directors.add(name));
    if (row.form === 'Director joined') directors.add(row.name);
    if (row.form === 'Director left') directors.delete(row.name);
  }
  const incorporation = timeline.find(r => r.form === 'Incorporation') ?? null;
  const latestAnnualReturn = returns.at(-1) ?? null;
  const latestAllotment = funding.filter(r => r.form === 'Share allotment').at(-1) ?? null;
  const recentEvents = [...included].sort((a, b) => chronological(b, a)).slice(0, 5);
  const formats = new Set(rows.filter(r => r.filed).map(r => /^\d{4}-/.test(r.raw.filed.trim()) ? 'ISO' : 'day-first'));
  if (formats.size > 1) addIssue('mixed-date-formats', 'info', 'Multiple date formats occur in the source.',
    rows.filter(r => r.filed).map(r => r.index));
  const units = new Set(accounts.map(r => r.raw.unit));
  if (units.size > 1) addIssue('mixed-money-units', 'info', 'Accounts use multiple monetary units.',
    rows.filter(r => r.form === 'Accounts' && r.revenueInr !== null).map(r => r.index));

  return {
    company: textValue(input.company), note: textValue(input.note),
    rows, issues, financials, timeline, returns, funding,
    overview: {
      incorporation, directors: [...directors], latestFinancial: financials.filter(f => !f.missing).at(-1) ?? null,
      latestShareholders: latestAnnualReturn?.shareholders ?? null,
      latestAnnualReturn, latestAllotment, recentEvents,
    },
    counts: { original: rows.length, included: included.length, accounts: accounts.length,
      duplicate: rows.filter(r => r.status === 'duplicate').length,
      superseded: rows.filter(r => r.status === 'superseded').length },
  };
}
