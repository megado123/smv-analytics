/**
 * Currency and number formatting utilities.
 */

/**
 * Format a number as USD currency with commas.
 * e.g. 12649.79 → "$12,649.79"
 */
export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value < 0 ? `-$${formatted}` : `$${formatted}`;
}
