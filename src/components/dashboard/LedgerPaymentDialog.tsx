"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { postApi } from "@/lib/api";
import { formatPrice, getApiErrorMessage, toDateInput } from "@/lib/utils";
import { planAllocation, round2 } from "@/lib/payment-plan";
import type { LedgerMonth } from "@/lib/dashboard/entities";

interface LedgerPaymentDialogProps {
  /** Who the money moves between — shown in the heading. */
  name: string;
  /** "pay" hands money out (farmer), "receive" takes it in (customer). */
  direction: "pay" | "receive";
  months: LedgerMonth[];
  currentMonthKey: string;
  /** API path and the identifying field for it, e.g. { farmer: id }. */
  endpoint: string;
  body: Record<string, unknown>;
  onClose: () => void;
  onSaved: () => void;
}

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank transfer" },
];

/**
 * Records a payment against a khata — a farmer being paid, or a customer
 * settling their account.
 *
 * Money rarely lands neatly inside one month: someone clears last month and
 * leaves a bit against this one, or takes an advance mid-month. So the dialog
 * answers both questions before anything is saved — which months this settles,
 * and what is left afterwards — by running the very allocation the server will
 * write.
 */
export function LedgerPaymentDialog({
  name,
  direction,
  months,
  currentMonthKey,
  endpoint,
  body,
  onClose,
  onSaved,
}: LedgerPaymentDialogProps) {
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState(() => toDateInput());
  const [method, setMethod] = useState("cash");
  const [applyTo, setApplyTo] = useState("oldest");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const previousDue = round2(
    months.filter((m) => m.monthKey < currentMonthKey).reduce((s, m) => s + m.due, 0)
  );
  const currentDue = round2(months.find((m) => m.monthKey === currentMonthKey)?.due ?? 0);
  const totalDue = round2(previousDue + currentDue);

  // What the khata looks like once this payment lands.
  const after = useMemo(() => {
    const value = Number(amount) || 0;
    const allocations = planAllocation(months, value, applyTo, currentMonthKey);
    const byMonth = new Map(allocations.map((a) => [a.monthKey, a.amount]));
    const remaining = months.map((m) => ({ ...m, due: round2(m.due - (byMonth.get(m.monthKey) ?? 0)) }));
    return {
      allocations,
      previousDue: round2(
        remaining.filter((m) => m.monthKey < currentMonthKey).reduce((s, m) => s + m.due, 0)
      ),
      currentDue: round2(remaining.find((m) => m.monthKey === currentMonthKey)?.due ?? -value),
      totalDue: round2(totalDue - value),
    };
  }, [amount, applyTo, months, currentMonthKey, totalDue]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter an amount above zero");
      return;
    }
    setSaving(true);
    try {
      await postApi(endpoint, {
        ...body,
        amount: value,
        paidAt,
        method,
        applyTo,
        notes: notes.trim() || undefined,
      });
      toast.success(
        direction === "pay"
          ? `${formatPrice(value)} paid to ${name}`
          : `${formatPrice(value)} received from ${name}`
      );
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const settleableMonths = months.filter((m) => m.due > 0 || m.monthKey === currentMonthKey);

  return (
    <div className="dash-modal-overlay">
      <div className="dash-modal max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold">
          {direction === "pay" ? `Pay ${name}` : `Receive from ${name}`}
        </h3>
        <p className="text-xs text-gray-500 mb-4">
          Previous dues {formatPrice(previousDue)} · This month {formatPrice(currentDue)} · Total{" "}
          {formatPrice(totalDue)}
        </p>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="dash-label">
              {direction === "pay" ? "Amount paid *" : "Amount received *"}
            </label>
            <input
              className="dash-input w-full"
              inputMode="decimal"
              autoFocus
              required
              placeholder={String(totalDue > 0 ? totalDue : "")}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {previousDue > 0 && (
                <button
                  type="button"
                  className="dash-btn-ghost text-xs py-1"
                  onClick={() => {
                    setAmount(String(previousDue));
                    setApplyTo("oldest");
                  }}
                >
                  Previous dues {formatPrice(previousDue)}
                </button>
              )}
              {currentDue > 0 && (
                <button
                  type="button"
                  className="dash-btn-ghost text-xs py-1"
                  onClick={() => {
                    setAmount(String(currentDue));
                    setApplyTo("current");
                  }}
                >
                  This month {formatPrice(currentDue)}
                </button>
              )}
              {totalDue > 0 && (
                <button
                  type="button"
                  className="dash-btn-ghost text-xs py-1"
                  onClick={() => {
                    setAmount(String(totalDue));
                    setApplyTo("oldest");
                  }}
                >
                  Clear everything {formatPrice(totalDue)}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="dash-label">Date</label>
              <input
                type="date"
                className="dash-input w-full"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
              />
            </div>
            <div>
              <label className="dash-label">Method</label>
              <select
                className="dash-input w-full"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
                {direction === "pay" && <option value="adjustment">Adjustment</option>}
                {direction === "receive" && <option value="card">Card</option>}
              </select>
            </div>
          </div>

          <div>
            <label className="dash-label">Settle</label>
            <select
              className="dash-input w-full"
              value={applyTo}
              onChange={(e) => setApplyTo(e.target.value)}
            >
              <option value="oldest">Oldest dues first, rest against this month</option>
              <option value="current">This month only</option>
              {settleableMonths.map((m) => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.label} only ({formatPrice(m.due)} due)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="dash-label">Note</label>
            <input
              className="dash-input w-full"
              placeholder="Optional"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {Number(amount) > 0 && (
            <div className="dash-card bg-[#ff5917]/10 border-[#ff5917]/30 p-3 text-sm">
              <p className="text-xs text-gray-400 mb-2">After this payment</p>
              <ul className="space-y-1">
                {after.allocations.map((a) => (
                  <li key={a.monthKey} className="text-gray-300">
                    {months.find((m) => m.monthKey === a.monthKey)?.label ?? a.monthKey} ←{" "}
                    {formatPrice(a.amount)}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-gray-300">
                <span>Previous dues {formatPrice(Math.max(0, after.previousDue))}</span>
                <span>This month {formatPrice(after.currentDue)}</span>
                <span className="font-semibold text-[#ff5917]">
                  {after.totalDue < 0
                    ? `Advance ${formatPrice(-after.totalDue)}`
                    : `Left ${formatPrice(after.totalDue)}`}
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-1">
            <button type="button" className="dash-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="dash-btn-primary" disabled={saving}>
              {saving ? "Saving…" : direction === "pay" ? "Record payment" : "Record receipt"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
