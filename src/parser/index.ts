import * as XLSX from 'xlsx';
import { UploadResponse } from '../types/finance';
import { DESIGNATED_NOTES, MonthlyData, parseBudgetVsActuals } from './budget';
import { detectFileType } from './detector';
import { parseStatementPeriod } from './statement';

function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
        return;
      }
      reject(new Error(`Failed to read file: ${file.name}`));
    };
    reader.readAsArrayBuffer(file);
  });
}

function formatGenerated(date: Date): string {
  const month = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date);
  const day = new Intl.DateTimeFormat('en-US', { day: '2-digit' }).format(date);
  const year = new Intl.DateTimeFormat('en-US', { year: 'numeric' }).format(date);
  const time = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  return `${month} ${day}, ${year} ${time}`;
}

function buildPayload(monthlyData: MonthlyData): UploadResponse {
  return {
    ...monthlyData,
    generated: formatGenerated(new Date()),
    designated_notes: DESIGNATED_NOTES,
  };
}

export async function parseFiles(files: File[]): Promise<UploadResponse> {
  if (!files.length || files.length > 2) {
    throw new Error('Upload 1 or 2 xlsx files.');
  }

  let monthlyData: MonthlyData | null = null;
  let statementPeriod = '';

  for (const file of files) {
    if (!file.name.endsWith('.xlsx')) {
      throw new Error(`Invalid file type: ${file.name}. Only .xlsx files are accepted.`);
    }

    const buffer = await readFileAsArrayBuffer(file);
    const workbook = XLSX.read(buffer, { type: 'array' });
    const fileType = detectFileType(workbook);

    if (fileType === 'statement_of_activity') {
      statementPeriod = parseStatementPeriod(workbook);
      continue;
    }

    if (fileType === 'budget_vs_actuals') {
      monthlyData = parseBudgetVsActuals(workbook);
      continue;
    }

    throw new Error(`Could not detect file type for: ${file.name}`);
  }

  if (!monthlyData) {
    throw new Error('A Budget vs Actuals export is required.');
  }

  if (statementPeriod && monthlyData.months.length > 0) {
    monthlyData.period_label = `${monthlyData.months[0]} – ${statementPeriod}`;
  }

  return buildPayload(monthlyData);
}
