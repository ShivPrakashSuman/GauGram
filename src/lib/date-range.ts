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
