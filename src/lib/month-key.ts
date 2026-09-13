/**
 * A khata month is a plain `YYYY-MM` string.
 *
 * Sorting it lexicographically is the same as sorting it chronologically, which
 * is what lets "everything before this month" be a simple string comparison in
 * both JavaScript and a Mongo aggregation.
 */
export function monthKeyOfDate(date: Date | string = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

/** The month before `monthKey`, e.g. '2026-01' → '2025-12'. */
export function previousMonthKey(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return monthKeyOfDate(new Date(y, m - 2, 1));
}

/** Inclusive start / exclusive end of the month, for date-range queries. */
export function monthBounds(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
}
