import * as XLSX from 'xlsx';

export function parseStatementPeriod(workbook: XLSX.WorkBook): string {
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const value = worksheet[XLSX.utils.encode_cell({ r: 2, c: 0 })]?.v;
  return String(value ?? '').trim();
}
