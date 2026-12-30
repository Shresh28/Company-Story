import { formatInr } from './display.js';

export function buildCompanyStory(data) {
  const accounts = data.financials.filter(row => !row.missing);
  const first = accounts[0];
  const last = accounts.at(-1);
  const story = [];
  if (first && last && first !== last) {
    const direction = last.revenueInr > first.revenueInr ? 'rose' :
      last.revenueInr < first.revenueInr ? 'fell' : 'was unchanged';
    story.push(`Revenue ${direction} from ${formatInr(first.revenueInr)} in ${first.financialYear} to ${formatInr(last.revenueInr)} in ${last.financialYear}.`);
  }
  const losses = accounts.filter(row => row.profitInr < 0).map(row => row.financialYear);
  if (losses.length) story.push('Losses were reported in ' + losses.join(' and ') + '.');
  const changes = data.timeline.filter(row => ['Director joined', 'Director left'].includes(row.form));
  if (changes.length) {
    story.push('Director changes included ' + changes.map(row =>
      row.name + (row.form === 'Director joined' ? ' joining' : ' leaving')).join(' and ') + '.');
  }
  if (data.issues.some(issue => issue.code === 'inferred-unit')) {
    story.push('The unit for S1239 is interpreted as crores and needs verification.');
  }
  if (data.issues.some(issue => issue.code === 'loan-chronology')) {
    story.push('The loan registration and repayment dates also need verification.');
  }
  return story;
}
