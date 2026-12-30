export function filterFilingRows(rows, query, form) {
  const term = query.trim().toLowerCase();
  return rows.filter(row => (!form || row.form === form) &&
    (!term || [row.id, row.form, row.filed, row.financialYear, row.status, JSON.stringify(row.raw)]
      .some(value => value?.toLowerCase().includes(term))));
}
