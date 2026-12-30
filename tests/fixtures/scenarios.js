const long = 'LongCompanyName'.repeat(16);

export const fixtures = {
  empty: { filings: [] },
  invalid: { company: { bad: true }, filings: [
    null,
    { id: { bad: true }, form: { bad: true }, filed: '31/02/2020' },
    { id: 'A', form: 'Accounts', filed: '2020-01-01', financial_year: '2019-20', unit: { bad: true }, revenue: 2, profit: 1 },
    { id: 'B', form: 'Director joined', name: { bad: true } },
    { id: 'C', form: 'Share allotment', shares: 'many', raised_inr: -1 },
    { id: { toString: null }, form: 'constructor' },
  ] },
  long: { company: long, filings: [
    { id: long, form: 'Incorporation', filed: '2016-07-11', capital_inr: 100000, directors: [long] },
    { id: 'A', form: 'Accounts', filed: '2025-10-01', financial_year: '2024-25', unit: 'rupees', revenue: 112460000, profit: 10230000 },
    { id: 'B', form: 'Annual return', filed: '2025-11-01', financial_year: '2024-25', shareholders: 5 },
    { id: 'C', form: 'Director joined', filed: '2025-11-02', name: long },
    { id: 'D', form: 'Share allotment', filed: '2025-11-03', shares: 10, raised_inr: 100000 },
  ] },
};
