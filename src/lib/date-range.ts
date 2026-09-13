/** Parses ?from / ?to into a range, defaulting to the current calendar month. */
export function rangeFromQuery(request: Request) {
  const { searchParams } = new URL(request.url);
  const now = new Date();

  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const start = from ? new Date(from) : new Date(now.getFullYear(), now.getMonth(), 1);
  start.setHours(0, 0, 0, 0);

  // `to` is inclusive in the UI's date pickers, so push the boundary to the end
  // of that day rather than its midnight.
  const end = to ? new Date(to) : now;
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

/**
 * The same-length window immediately before `start`.
 *
 * "₹42,000 this month" says nothing on its own; "₹42,000, up 12% on the month
 * before" is the sentence an owner can act on.
 */
export function previousRange(start: Date, end: Date) {
  const span = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - span);
  return { start: prevStart, end: prevEnd };
}

/**
 * Day buckets for a short window, month buckets for a long one — a year of
 * daily points is unreadable on a chart this size.
 */
export function bucketFormat(start: Date, end: Date) {
  const days = (end.getTime() - start.getTime()) / 86_400_000;
  return days > 92 ? '%Y-%m' : '%Y-%m-%d';
}
