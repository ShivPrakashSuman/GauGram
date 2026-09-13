"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { LedgerPaymentDialog } from "@/components/dashboard/LedgerPaymentDialog";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { fetchApi, postApi, deleteApi } from "@/lib/api";
import type { CustomerLedger, CustomerMonth } from "@/lib/dashboard/entities";
import { formatDate, formatPrice, getApiErrorMessage, toDateInput } from "@/lib/utils";

const emptyLine = { name: "", qty: "", unit: "LTR", rate: "" };

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "amber" | "green";
}) {
  return (
    <div className="dash-card">
      <p className="text-gray-400 text-xs">{label}</p>
      <p
        className={`dash-stat-value ${
          tone === "amber" ? "text-amber-400" : tone === "green" ? "text-green-400" : ""
        }`}
      >
        {value}
      </p>
      {hint && <p className="text-[11px] text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

export default function CustomerKhataPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<CustomerLedger | null>(null);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [monthFilter, setMonthFilter] = useState("");

  const [lines, setLines] = useState([{ ...emptyLine }]);
  const [entryDate, setEntryDate] = useState(() => toDateInput());
  const [entryNote, setEntryNote] = useState("");
  const [savingEntry, setSavingEntry] = useState(false);

  const [payOpen, setPayOpen] = useState(false);
  const [busyMonth, setBusyMonth] = useState<string | null>(null);
  const [removing, setRemoving] = useState<{ kind: "entry" | "payment"; id: string } | null>(null);
  const [clearing, setClearing] = useState<CustomerMonth | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query: Record<string, string> = {};
      if (showArchived) query.archived = "true";
      if (monthFilter) query.month = monthFilter;
      setData(await fetchApi<CustomerLedger>(`/customer-ledger/${id}`, query));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id, showArchived, monthFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const lineTotal = lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    const items = lines
      .filter((l) => l.name.trim() && Number(l.qty) > 0)
      .map((l) => ({ name: l.name.trim(), qty: Number(l.qty), unit: l.unit, rate: Number(l.rate) }));
    if (!items.length) {
      toast.error("Add at least one item with a quantity");
      return;
    }
    setSavingEntry(true);
    try {
      await postApi("/customer-deliveries", {
        customer: id,
        deliveryDate: entryDate,
        notes: entryNote.trim() || undefined,
        items,
      });
      toast.success("Entry added");
      setLines([{ ...emptyLine }]);
      setEntryNote("");
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingEntry(false);
    }
  }

  /** Settles one month exactly, rather than letting the money run oldest-first. */
  async function settleMonth(month: CustomerMonth) {
    setBusyMonth(month.monthKey);
    try {
      await postApi("/customer-payments", {
        customer: id,
        amount: month.outstanding,
        applyTo: month.monthKey,
        method: "cash",
        notes: `Settled ${month.label}`,
      });
      toast.success(`${month.label} settled`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyMonth(null);
    }
  }

  async function removeRow() {
    if (!removing) return;
    setWorking(true);
    try {
      await deleteApi(
        removing.kind === "entry"
          ? `/customer-deliveries/${removing.id}`
          : `/customer-payments/${removing.id}`
      );
      toast.success(removing.kind === "entry" ? "Entry removed" : "Payment removed");
      setRemoving(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setWorking(false);
    }
  }

  async function clearMonth() {
    if (!clearing) return;
    setWorking(true);
    try {
      await deleteApi(`/customer-ledger/${id}/month/${clearing.monthKey}`);
      toast.success(`${clearing.label} cleared`);
      setClearing(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setWorking(false);
    }
  }

  if (loading && !data) {
    return (
      <DashboardShell title="Customer Khata">
        <div className="dash-skeleton h-64 rounded-lg" />
      </DashboardShell>
    );
  }

  if (!data) {
    return (
      <DashboardShell title="Customer Khata">
        <p className="text-gray-400">Could not load this khata.</p>
      </DashboardShell>
    );
  }

  const s = data.summary;
  const current = data.currentMonth;
  const c = data.customer;

  return (
    <DashboardShell title={c.name}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <Link href="/dashboard/customer-ledger" className="text-[#ff5917] text-sm">
            ← All khatas
          </Link>
          <span className="text-sm text-gray-500">
            {c.phone}
            {c.city ? ` · ${c.city}` : ""}
          </span>
          <Link href={`/dashboard/customers/${c._id}`} className="dash-btn-ghost text-sm">
            Profile
          </Link>
          <button
            type="button"
            className="dash-btn-primary text-sm ml-auto"
            onClick={() => setPayOpen(true)}
          >
            Receive payment
          </button>
        </div>

        {/* The money question, in the order the customer asks it. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <StatCard
            label="Previous months due"
            value={formatPrice(s.previousDue)}
            hint="carried in from before this month"
            tone={s.previousDue > 0 ? "amber" : undefined}
          />
          <StatCard
            label={`${current.label} — billed`}
            value={formatPrice(current.billed)}
            hint={`${current.entries} entries`}
          />
          <StatCard
            label={`${current.label} — received`}
            value={formatPrice(current.paid)}
            hint={`${formatPrice(current.outstanding)} still due this month`}
            tone="green"
          />
          <StatCard
            label="Total outstanding"
            value={formatPrice(s.outstanding)}
            hint={`${formatPrice(s.totalBilled)} billed · ${formatPrice(s.totalPaid)} received`}
          />
        </div>

        {/* Month summary — the view the shopkeeper reads out at settlement time. */}
        <div className="dash-card">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <h3 className="text-sm font-medium text-gray-400">Month by month</h3>
            <select
              className="dash-input w-auto ml-auto text-sm"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="">All months</option>
              {data.months.map((m) => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.label}
                </option>
              ))}
            </select>
            <button type="button" className="dash-btn-ghost text-sm" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? "← Live khata" : "Cleared months"}
            </button>
          </div>
          {data.months.length === 0 ? (
            <p className="text-gray-500 text-sm">Nothing recorded yet.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Entries</th>
                    <th>Billed</th>
                    <th>Received</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.months.map((m) => (
                    <tr key={m.monthKey}>
                      <td className="whitespace-nowrap">{m.label}</td>
                      <td>{m.entries}</td>
                      <td>{formatPrice(m.billed)}</td>
                      <td className="text-green-400">{formatPrice(m.paid)}</td>
                      <td className={m.outstanding > 0 ? "text-amber-400" : ""}>
                        {formatPrice(m.outstanding)}
                      </td>
                      <td>
                        <span
                          className={
                            m.status === "paid"
                              ? "dash-badge dash-badge-success"
                              : m.status === "partial"
                                ? "dash-badge dash-badge-warning"
                                : "dash-badge"
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        {m.outstanding > 0 ? (
                          <button
                            type="button"
                            className="dash-btn-ghost text-xs"
                            disabled={busyMonth === m.monthKey}
                            onClick={() => settleMonth(m)}
                          >
                            {busyMonth === m.monthKey ? "Settling…" : `Settle ${formatPrice(m.outstanding)}`}
                          </button>
                        ) : (
                          m.entries > 0 &&
                          !showArchived && (
                            <button
                              type="button"
                              className="dash-btn-ghost text-xs"
                              onClick={() => setClearing(m)}
                            >
                              Clear
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add what the customer took today. */}
        <form className="dash-card" onSubmit={addEntry}>
          <h3 className="text-sm font-medium text-gray-400 mb-3">Add entry</h3>
          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="dash-label">Date</label>
              <input
                type="date"
                className="dash-input w-full"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div>
              <label className="dash-label">Note</label>
              <input
                className="dash-input w-full"
                placeholder="Optional"
                value={entryNote}
                onChange={(e) => setEntryNote(e.target.value)}
              />
            </div>
          </div>
          {lines.map((line, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 mb-2">
              <input
                className="dash-input col-span-4"
                placeholder="Item (milk, dahi…)"
                value={line.name}
                onChange={(e) =>
                  setLines((ls) => ls.map((l, j) => (j === i ? { ...l, name: e.target.value } : l)))
                }
              />
              <input
                className="dash-input col-span-2"
                placeholder="Qty"
                inputMode="decimal"
                value={line.qty}
                onChange={(e) =>
                  setLines((ls) => ls.map((l, j) => (j === i ? { ...l, qty: e.target.value } : l)))
                }
              />
              <select
                className="dash-input col-span-2"
                value={line.unit}
                onChange={(e) =>
                  setLines((ls) => ls.map((l, j) => (j === i ? { ...l, unit: e.target.value } : l)))
                }
              >
                <option>LTR</option>
                <option>KG</option>
                <option>PCS</option>
              </select>
              <input
                className="dash-input col-span-3"
                placeholder="Rate"
                inputMode="decimal"
                value={line.rate}
                onChange={(e) =>
                  setLines((ls) => ls.map((l, j) => (j === i ? { ...l, rate: e.target.value } : l)))
                }
              />
              <div className="col-span-1 flex items-center">
                {lines.length > 1 && (
                  <button
                    type="button"
                    className="dash-btn-ghost text-xs w-full"
                    onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                    aria-label="Remove line"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 mt-2">
            <button
              type="button"
              className="dash-btn-ghost"
              onClick={() => setLines((ls) => [...ls, { ...emptyLine }])}
            >
              + Another item
            </button>
            <span className="text-sm text-gray-400">Total {formatPrice(lineTotal)}</span>
          </div>
          <button type="submit" className="dash-btn-primary w-full mt-3" disabled={savingEntry}>
            {savingEntry ? "Adding…" : "Add to khata"}
          </button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="dash-card min-w-0">
            <h3 className="text-sm font-medium text-gray-400 mb-3">
              {showArchived ? "Cleared entries" : "Entries"}
              {monthFilter && <span className="text-gray-500"> · filtered</span>}
            </h3>
            {data.deliveries.length === 0 ? (
              <p className="text-gray-500 text-sm">Nothing here.</p>
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Amount</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.deliveries.map((d) => (
                      <tr key={d._id}>
                        <td className="whitespace-nowrap">{formatDate(d.deliveryDate)}</td>
                        <td>
                          {d.items
                            .map((i) => `${i.name} ${i.qty}${i.unit ?? ""} × ${formatPrice(i.rate)}`)
                            .join(", ")}
                          {d.notes && <span className="text-gray-500"> · {d.notes}</span>}
                        </td>
                        <td>{formatPrice(d.totalAmount)}</td>
                        <td>
                          {!showArchived && (
                            <button
                              type="button"
                              className="dash-btn-danger text-xs"
                              onClick={() => setRemoving({ kind: "entry", id: d._id })}
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="dash-card min-w-0">
            <h3 className="text-sm font-medium text-gray-400 mb-3">
              {showArchived ? "Cleared payments" : "Payments"}
            </h3>
            {data.payments.length === 0 ? (
              <p className="text-gray-500 text-sm">Nothing here.</p>
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Settled</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p._id}>
                        <td className="whitespace-nowrap">{formatDate(p.paidAt)}</td>
                        <td className="font-medium">{formatPrice(p.amount)}</td>
                        <td className="capitalize">
                          {p.method}
                          {p.selfPaid && <span className="text-gray-500"> · by customer</span>}
                          {p.status !== "success" && (
                            <span className="dash-badge dash-badge-warning ml-1">{p.status}</span>
                          )}
                        </td>
                        <td className="text-gray-400">
                          {(p.allocations ?? []).length
                            ? p.allocations!
                                .map(
                                  (a) =>
                                    `${data.months.find((m) => m.monthKey === a.monthKey)?.label ?? a.monthKey} ${formatPrice(a.amount)}`
                                )
                                .join(", ")
                            : "—"}
                        </td>
                        <td>
                          {!showArchived && (
                            <button
                              type="button"
                              className="dash-btn-danger text-xs"
                              onClick={() => setRemoving({ kind: "payment", id: p._id })}
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {payOpen && (
        <LedgerPaymentDialog
          name={c.name}
          direction="receive"
          months={data.months}
          currentMonthKey={current.monthKey}
          endpoint="/customer-payments"
          body={{ customer: id }}
          onClose={() => setPayOpen(false)}
          onSaved={load}
        />
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title={removing?.kind === "payment" ? "Remove payment" : "Remove entry"}
        message={
          removing?.kind === "payment"
            ? "The amount goes back into the customer's dues."
            : "This entry is removed from the khata and the month's bill drops by its amount."
        }
        onCancel={() => setRemoving(null)}
        onConfirm={removeRow}
        loading={working}
      />

      <ConfirmDialog
        open={Boolean(clearing)}
        title={`Clear ${clearing?.label ?? ""}`}
        message={`Its ${clearing?.entries ?? 0} entries and the payments that settled them move to the archive. The balance stays correct and you can still view them under "Cleared months".`}
        onCancel={() => setClearing(null)}
        onConfirm={clearMonth}
        loading={working}
      />
    </DashboardShell>
  );
}
