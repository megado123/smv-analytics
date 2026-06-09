import * as XLSX from 'xlsx';

export type DetectedFileType = 'statement_of_activity' | 'budget_vs_actuals' | 'unknown';

function getWorksheet(workbook: XLSX.WorkBook): XLSX.WorkSheet {
  return workbook.Sheets[workbook.SheetNames[0]];
}

function getBounds(worksheet: XLSX.WorkSheet) {
  return XLSX.utils.decode_range(worksheet['!ref'] ?? 'A1:A1');
}

function getCellText(worksheet: XLSX.WorkSheet, row: number, col: number): string {
  const value = worksheet[XLSX.utils.encode_cell({ r: row - 1, c: col - 1 })]?.v;
  return String(value ?? '').toLowerCase();
}

export function detectFileType(workbook: XLSX.WorkBook): DetectedFileType {
  const worksheet = getWorksheet(workbook);
  const bounds = getBounds(worksheet);
  const maxRow = Math.min(10, bounds.e.r + 1);

  for (let row = 1; row <= maxRow; row += 1) {
    for (let col = 1; col <= bounds.e.c + 1; col += 1) {
      const text = getCellText(worksheet, row, col);
      if (!text) {
        continue;
      }
      if (text.includes('statement of activity')) {
        return 'statement_of_activity';
      }
      if (text.includes('budget vs. actuals') || text.includes('budget vs actuals')) {
        return 'budget_vs_actuals';
      }
    }
  }

  return 'unknown';
}
