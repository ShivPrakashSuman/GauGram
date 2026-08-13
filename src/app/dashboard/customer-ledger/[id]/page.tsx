"use client";

import { useCallback, useEffect, useState } from "react";
import { use } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi, postApi, deleteApi } from "@/lib/api";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";

interface Line {
  name: string;
  qty: number;
  unit?: string;
  rate: number;
  amount: number;
}

interface Delivery {
  _id: string;
  deliveryDate: string;
  items: Line[];
  totalAmount: number;
  monthKey: string;
  notes?: string;
}

interface Payment {
  _id: string;
  amount: number;
  paidAt: string;
  method: string;
  status: string;
  selfPaid?: boolean;
  reference?: string;
  monthKey?: string;
}

interface Month {
  monthKey: string;
  label: string;
  billed: number;
  paid: number;
  outstanding: number;
  status: "paid" | "partial" | "unpaid";
  entries: number;
}

interface Ledger {
  customer: { name: string; phone?: string; email?: string; city?: string };
  months: Month[];
  summary: { totalBilled: number; totalPaid: number; outstanding: number; monthsTracked: number };
  deliveries: Delivery[];
  payments: Payment[];
}

const emptyLine = { name: "", qty: "", unit: "LTR", rate: "" };

export default function CustomerKhataPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Ledger | null>(null);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  const [lines, setLines] = useState([{ ...emptyLine }]);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingEntry, setSavingEntry] = useState(false);

  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("cash");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingPay, setSavingPay] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchApi<Ledger>(`/customer-ledger/${id}`, showArchived ? { archived: "true" } : {}));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id, showArchived]);

  useEffect(() => {
    void load();
  }, [load]);

  const lineTotal = lines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0),
    0
  );

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    setSavingEntry(true);
    try {
      await postApi("/customer-deliveries", {
        customer: id,
        deliveryDate: entryDate,
        items: lines
          .filter((l) => l.name.trim() && Number(l.qty) > 0)
          .map((l) => ({ name: l.name.trim(), qty: Number(l.qty), unit: l.unit, rate: Number(l.rate) })),
      });
      toast.success("Entry added");
      setLines([{ ...emptyLine }]);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingEntry(false);
    }
  }

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    setSavingPay(true);
    try {
      await postApi("/customer-payments", {
        customer: id,
        amount: Number(payAmount),
        paidAt: payDate,
        method: payMethod,
      });
      toast.success("Payment recorded");
      setPayAmount("");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPay(false);
    }
  }

  async function clearMonth(month: Month) {
    if (
      !confirm(
        `Clear ${month.label}? Its ${month.entries} entries and the payments that settled them move to the archive. The balance stays correct and you can still view them.`
      )
    ) {
      return;
    }
    try {
      const r = await deleteApi<{ entries: number }>(`/customer-ledger/${id}/month/${month.monthKey}`);
      toast.success(`${month.label} cleared`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  if (loading && !data) {
    return (
      <DashboardShell title="Customer Khata">
        <p className="text-gray-400">Loading…</p>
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

  return (
    <DashboardShell title={data.customer.name}>
      <div className="space-y-4">
        <Link href="/dashboard/customer-ledger" className="text-[#ff5917] text-sm">
          ← All khatas
        </Link>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Outstanding</p>
            <p className="dash-stat-value">{formatPrice(s.outstanding)}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Billed</p>
            <p className="dash-stat-value">{formatPrice(s.totalBilled)}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Received</p>
            <p className="dash-stat-value">{formatPrice(s.totalPaid)}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Months</p>
            <p className="dash-stat-value">{s.monthsTracked}</p>
          </div>
        </div>

        {/* Month summary — the view the shopkeeper reads out at settlement time. */}
        <div className="dash-card">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Month by month</h3>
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
                    <th>Paid</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.months.map((m) => (
                    <tr key={m.monthKey}>
                      <td>{m.label}</td>
                      <td>{m.entries}</td>
                      <td>{formatPrice(m.billed)}</td>
                      <td>{formatPrice(m.paid)}</td>
                      <td>{formatPrice(m.outstanding)}</td>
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
                      <td>
                        {m.status === "paid" && !showArchived && (
                          <button type="button" className="dash-btn-ghost" onClick={() => clearMonth(m)}>
                            Clear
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Add what the customer took today. */}
          <form className="dash-card" onSubmit={addEntry}>
            <h3 className="text-sm font-medium text-gray-400 mb-3">Add entry</h3>
            <label className="dash-label">Date</label>
            <input
              type="date"
              className="dash-input w-full mb-3"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
            {lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 mb-2">
                <input
                  className="dash-input col-span-5"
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

          {/* Money received at the counter. */}
          <form className="dash-card" onSubmit={recordPayment}>
            <h3 className="text-sm font-medium text-gray-400 mb-3">Record payment</h3>
            <label className="dash-label">Amount</label>
            <input
              className="dash-input w-full mb-3"
              inputMode="decimal"
              placeholder={String(s.outstanding || "")}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
            />
            <label className="dash-label">Date</label>
            <input
              type="date"
              className="dash-input w-full mb-3"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
            />
            <label className="dash-label">Method</label>
            <select
              className="dash-input w-full mb-3"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank">Bank</option>
              <option value="card">Card</option>
            </select>
            <button type="submit" className="dash-btn-primary w-full" disabled={savingPay}>
              {savingPay ? "Saving…" : "Record payment"}
            </button>
            {s.outstanding > 0 && (
              <button
                type="button"
                className="dash-btn-ghost w-full mt-2"
                onClick={() => setPayAmount(String(s.outstanding))}
              >
                Full settlement — {formatPrice(s.outstanding)}
              </button>
            )}
          </form>
        </div>

        <div className="flex justify-end">
          <button type="button" className="dash-btn-ghost" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "← Back to live khata" : "View cleared months"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="dash-card min-w-0">
            <h3 className="text-sm font-medium text-gray-400 mb-3">
              {showArchived ? "Cleared entries" : "Entries"}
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
                    </tr>
                  </thead>
                  <tbody>
                    {data.deliveries.map((d) => (
                      <tr key={d._id}>
                        <td>{formatDate(d.deliveryDate)}</td>
                        <td>
                          {d.items.map((i) => `${i.name} ${i.qty}${i.unit ?? ""}`).join(", ")}
                        </td>
                        <td>{formatPrice(d.totalAmount)}</td>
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
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p._id}>
                        <td>{formatDate(p.paidAt)}</td>
                        <td>{formatPrice(p.amount)}</td>
                        <td className="capitalize">
                          {p.method}
                          {p.selfPaid && <span className="text-gray-500"> · by customer</span>}
                        </td>
                        <td>
                          <span
                            className={
                              p.status === "success"
                                ? "dash-badge dash-badge-success"
                                : p.status === "pending"
                                  ? "dash-badge dash-badge-warning"
                                  : "dash-badge"
                            }
                          >
                            {p.status}
                          </span>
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
    </DashboardShell>
  );
}
