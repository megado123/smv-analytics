import * as XLSX from 'xlsx';
import { DashboardData, PlanVsActualRow } from '../types/finance';

export type MonthlyData = Omit<DashboardData, 'generated' | 'designated_notes'>;

export const DESIGNATED_FRIENDLY: Record<string, string> = {
  'Building Improvement Funds': 'Building Improvements',
  'Mexico Missions Trip': 'Mexico Missions Trip',
  'Missions - L McCullough': 'Missions Support — L. McCullough',
  'Mortgage Elimination': 'Mortgage Elimination',
  'Outreach - Food Distributions': 'Outreach Food Distributions',
  'SMV Compassion Fund': 'Compassion Fund',
  'Vineyard Kids': 'Kids Ministry',
  'Worship & Music': 'Worship & Music',
  'Youth Group': 'Youth Group',
  'Convoy of Hope': 'Convoy of Hope',
  'General Missions': 'General Missions',
};

export const SPEND_TOTAL_MAP: Record<string, string> = {
  'Total COMMUNITY LIFE': 'Community & Hospitality',
  'Total FACILITIES EXPENSES': 'Building & Utilities',
  'Total INREACH': 'Care for Our Church Family',
  'Total OFFICE EXPENSE': 'Office & Technology',
  'Total OUTREACH': 'Outreach & Missions',
  'Total PAYROLL AND RELATED EXPENSES': 'Pastors & Staff',
  'Total VINEYARD KIDS': 'Kids Ministry',
  'Total WORSHIP / MUSIC MINISTRY': 'Worship & Music',
};

export const PLAN_INTEREST: Record<string, string> = {
  'Total Revenue': 'Total Income',
  'Total TITHES AND OFFERINGS': 'Tithes & Offerings',
  'Total MISC REVENUE SERVICES': 'Rental Income',
  'Total COMMUNITY LIFE': 'Community & Hospitality',
  'Total FACILITIES EXPENSES': 'Building & Utilities',
  'Total OFFICE EXPENSE': 'Office & Technology',
  'Total OUTREACH': 'Outreach & Missions',
  'Total PAYROLL AND RELATED EXPENSES': 'Pastors & Staff',
  'Total VINEYARD KIDS': 'Kids Ministry',
  'Total WORSHIP / MUSIC MINISTRY': 'Worship & Music',
  'Total Expenditures': 'Total Spending',
};

export const PLAN_ORDER = [
  'Total Income',
  'Tithes & Offerings',
  'Rental Income',
  'Total Spending',
  'Pastors & Staff',
  'Building & Utilities',
  'Outreach & Missions',
  'Community & Hospitality',
  'Office & Technology',
  'Worship & Music',
  'Kids Ministry',
] as const;

export const DESIGNATED_NOTES: Record<string, string> = {
  'Outreach Food Distributions': 'Groceries shared with neighbors in need.',
  'Mortgage Elimination': 'Extra payments toward owning our building.',
  'Mexico Missions Trip': 'Sponsoring our team serving in Mexico.',
  'Kids Ministry': 'Supplies, events, and equipment for Vineyard Kids.',
  'Building Improvements': 'Designated gifts for facility upgrades.',
  'Missions Support — L. McCullough': 'Supporting our missionary partner.',
  'Worship & Music': 'Sound, instruments, and worship resources.',
  'Compassion Fund': 'Helping church family through hardship.',
  'Youth Group': 'Supporting our youth ministry.',
  'Convoy of Hope': 'Disaster relief and global outreach.',
};

function getWorksheet(workbook: XLSX.WorkBook): XLSX.WorkSheet {
  return workbook.Sheets[workbook.SheetNames[0]];
}

function getBounds(worksheet: XLSX.WorkSheet) {
  return XLSX.utils.decode_range(worksheet['!ref'] ?? 'A1:A1');
}

function getCellValue(worksheet: XLSX.WorkSheet, row: number, col: number): unknown {
  return worksheet[XLSX.utils.encode_cell({ r: row - 1, c: col - 1 })]?.v;
}

function num(value: unknown): number {
  if (value == null) {
    return 0;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  const text = String(value).trim();
  if (!text) {
    return 0;
  }

  const normalized = text
    .replace(/[$,]/g, '')
    .replace(/^\((.*)\)$/, '-$1');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseBudgetVsActuals(workbook: XLSX.WorkBook): MonthlyData {
  const worksheet = getWorksheet(workbook);
  const bounds = getBounds(worksheet);
  const period = String(getCellValue(worksheet, 3, 1) ?? '').trim();
  const monthActualCols: Array<[number, string]> = [];
  let totalActualCol: number | null = null;
  let totalBudgetCol: number | null = null;

  for (let col = 1; col <= bounds.e.c + 1; col += 1) {
    const header = getCellValue(worksheet, 5, col);
    if (typeof header !== 'string') {
      continue;
    }

    const headerText = header.trim();
    if (headerText.toLowerCase() === 'total') {
      for (let offset = 0; offset < 5; offset += 1) {
        const subheader = String(getCellValue(worksheet, 6, col + offset) ?? '').trim().toLowerCase();
        if (subheader === 'actual') {
          totalActualCol = col + offset;
        }
        if (subheader === 'budget') {
          totalBudgetCol = col + offset;
        }
      }
      continue;
    }

    if (/\d{4}/.test(headerText)) {
      for (let offset = 0; offset < 5; offset += 1) {
        const subheader = String(getCellValue(worksheet, 6, col + offset) ?? '').trim().toLowerCase();
        if (subheader === 'actual') {
          monthActualCols.push([col + offset, headerText]);
          break;
        }
      }
    }
  }

  const months = monthActualCols.map(([, label]) => label);
  const monthlyData: MonthlyData = {
    period_label: period,
    months,
    latest_month: months.length > 0 ? months[months.length - 1] : '',
    latest_idx: months.length - 1,
    revenue_by_month: [],
    spending_by_month: [],
    net_by_month: [],
    ytd_revenue: 0,
    ytd_spending: 0,
    ytd_net: 0,
    spending_by_category: {},
    spending_by_category_ytd: {},
    giving_breakdown: {},
    designated_ytd: {},
    plan_vs_actual: [],
  };

  const rowMonthValues = (rowNum: number) => monthActualCols.map(([col]) => num(getCellValue(worksheet, rowNum, col)));
  const planFound = new Map<string, [number, number]>();
  let inExpenditures = false;
  let inDesignated = false;

  for (let row = 7; row <= bounds.e.r + 1; row += 1) {
    const rawLabel = getCellValue(worksheet, row, 1);
    if (rawLabel == null) {
      continue;
    }

    const label = String(rawLabel).trim();
    if (!label) {
      continue;
    }

    if (label === 'Expenditures') {
      inExpenditures = true;
      continue;
    }
    if (label === 'Revenue') {
      inExpenditures = false;
      continue;
    }
    if (label === 'Designated Giving') {
      inDesignated = true;
      continue;
    }
    if (label === 'Total Designated Giving') {
      inDesignated = false;
    }

    if (label === 'Total Revenue') {
      monthlyData.revenue_by_month = rowMonthValues(row);
      if (totalActualCol !== null) {
        monthlyData.ytd_revenue = num(getCellValue(worksheet, row, totalActualCol));
      }
    } else if (label === 'Total Expenditures') {
      monthlyData.spending_by_month = rowMonthValues(row);
      if (totalActualCol !== null) {
        monthlyData.ytd_spending = num(getCellValue(worksheet, row, totalActualCol));
      }
    } else if (label === 'Net Revenue' || label === 'Net Operating Revenue') {
      monthlyData.net_by_month = rowMonthValues(row);
      if (totalActualCol !== null) {
        monthlyData.ytd_net = num(getCellValue(worksheet, row, totalActualCol));
      }
    }

    if (label in SPEND_TOTAL_MAP && inExpenditures) {
      const friendly = SPEND_TOTAL_MAP[label];
      const values = rowMonthValues(row);
      monthlyData.spending_by_category[friendly] = values.length > 0 && monthlyData.latest_idx >= 0
        ? values[monthlyData.latest_idx]
        : 0;
      if (totalActualCol !== null) {
        monthlyData.spending_by_category_ytd[friendly] = num(getCellValue(worksheet, row, totalActualCol));
      }
    }

    if (label === 'Total MISC REVENUE SERVICES') {
      const values = rowMonthValues(row);
      monthlyData.giving_breakdown['Rental Income'] = values.length > 0 && monthlyData.latest_idx >= 0
        ? values[monthlyData.latest_idx]
        : 0;
    } else if (label === 'Total Designated Giving') {
      const values = rowMonthValues(row);
      monthlyData.giving_breakdown['Gifts for Specific Causes'] = values.length > 0 && monthlyData.latest_idx >= 0
        ? values[monthlyData.latest_idx]
        : 0;
    } else if (label === 'TITHES AND OFFERINGS') {
      const values = rowMonthValues(row);
      monthlyData.giving_breakdown['Tithes & Offerings'] = values.length > 0 && monthlyData.latest_idx >= 0
        ? values[monthlyData.latest_idx]
        : 0;
    }

    if (inDesignated && totalActualCol !== null && !label.startsWith('Total')) {
      const ytdValue = num(getCellValue(worksheet, row, totalActualCol));
      if (ytdValue > 0) {
        const friendly = DESIGNATED_FRIENDLY[label] ?? label;
        monthlyData.designated_ytd[friendly] = (monthlyData.designated_ytd[friendly] ?? 0) + ytdValue;
      }
    }

    if (label in PLAN_INTEREST && totalActualCol !== null && totalBudgetCol !== null) {
      planFound.set(PLAN_INTEREST[label], [
        num(getCellValue(worksheet, row, totalActualCol)),
        num(getCellValue(worksheet, row, totalBudgetCol)),
      ]);
    }
  }

  monthlyData.plan_vs_actual = PLAN_ORDER.flatMap<PlanVsActualRow>((name) => {
    const values = planFound.get(name);
    if (!values) {
      return [];
    }

    const [actual, budget] = values;
    return [{
      name,
      actual,
      budget,
      pct: budget ? actual / budget : null,
    }];
  });

  return monthlyData;
}
