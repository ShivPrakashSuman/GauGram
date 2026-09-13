export interface MonthDue {
  monthKey: string;
  due: number;
}

export interface Allocation {
  monthKey: string;
  amount: number;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Splits a payment across the months it settles.
 *
 * Pure and shared on purpose: the API writes what this returns, and the payment
 * dialog runs the same function to show "after this, previous dues ₹x and this
 * month ₹y" before the admin commits. One formula, so the preview cannot
 * promise something the save does not do.
 *
 * `oldest` clears the oldest unpaid month first and runs down from there;
 * anything left over sits against the current month as an advance — which is
 * exactly what a farmer taking money mid-month is. `current` or an explicit
 * month key puts the whole amount on that one month.
 */
export function planAllocation(
  months: MonthDue[],
  amount: number,
  applyTo: string,
  currentKey: string
): Allocation[] {
  const total = round2(Number(amount) || 0);
  if (total <= 0) return [];

  if (applyTo && applyTo !== 'oldest') {
    return [{ monthKey: applyTo === 'current' ? currentKey : applyTo, amount: total }];
  }

  const allocations: Allocation[] = [];
  let left = total;

  for (const month of [...months].sort((a, b) => a.monthKey.localeCompare(b.monthKey))) {
    if (left <= 0) break;
    if (month.due <= 0) continue;
    const take = round2(Math.min(left, month.due));
    allocations.push({ monthKey: month.monthKey, amount: take });
    left = round2(left - take);
  }

  if (left > 0) {
    const current = allocations.find((a) => a.monthKey === currentKey);
    if (current) current.amount = round2(current.amount + left);
    else allocations.push({ monthKey: currentKey, amount: left });
  }

  return allocations;
}
