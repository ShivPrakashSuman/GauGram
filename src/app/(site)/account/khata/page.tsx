"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { toast } from "sonner";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { fetchApi, postApi } from "@/lib/api";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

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
  customer: { name: string; phone?: string };
  months: Month[];
  currentMonth: Month;
  previousDue: number;
  summary: {
    totalBilled: number;
    totalPaid: number;
    outstanding: number;
    monthsTracked: number;
    currentMonthBilled: number;
    currentMonthPaid: number;
    currentMonthDue: number;
    previousDue: number;
  };
  deliveries: {
    _id: string;
    deliveryDate: string;
    items: { name: string; qty: number; unit?: string; rate: number; amount: number }[];
    totalAmount: number;
  }[];
  payments: { _id: string; amount: number; paidAt: string; method: string; status: string }[];
}

export default function MyKhataPage() {
  const [data, setData] = useState<Ledger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchApi<Ledger>("/customer-ledger/me"));
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not load your account"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setPaying(true);
    try {
      const r = await postApi<{
        gatewayReady: boolean;
        amount: number;
        paymentId: string;
        key?: string;
        orderId?: string;
        currency?: string;
      }>("/customer-payments/me", { amount: Number(amount) });

      if (!r.gatewayReady || !r.key || !r.orderId) {
        // Honest about the state of things rather than pretending it went through.
        toast.info("Online payment isn't available right now. Please pay at the store — we've noted your request.");
        setAmount("");
        load();
        return;
      }

      if (!window.Razorpay) {
        toast.error("Payment window could not load. Please check your connection and retry.");
        return;
      }

      const rzp = new window.Razorpay({
        key: r.key,
        order_id: r.orderId,
        amount: r.amount * 100,
        currency: r.currency || "INR",
        name: "GauGram",
        description: "Monthly account payment",
        theme: { color: "#ff5917" },
        handler: async (resp?: unknown) => {
          const p = resp as RazorpayHandlerResponse;
          try {
            // The balance only moves once the server has checked the signature.
            await postApi("/customer-payments/verify", {
              paymentId: r.paymentId,
              razorpay_order_id: p.razorpay_order_id,
              razorpay_payment_id: p.razorpay_payment_id,
              razorpay_signature: p.razorpay_signature,
            });
            toast.success("Payment received — thank you!");
            setAmount("");
            load();
          } catch {
            toast.error("Payment taken but not confirmed. Please contact us before paying again.");
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast.info("Payment cancelled");
            setPaying(false);
          },
        },
      });
      rzp.open();
      return; // the handler owns `paying` from here
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
    setPaying(false);
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <Breadcrumb title="My Monthly Account" />
      <section className="bd-py-default">
        <div className="container">
          {loading ? (
            <p className="text-center py-5">Loading…</p>
          ) : error ? (
            <div className="text-center py-5">
              <p className="mb-3">{error}</p>
              <p className="text-muted">
                Monthly accounts are opened at the store. Ask us to link yours and it will show up here.
              </p>
              <Link href="/contact" className="btn btn-primary mt-3">
                Contact us
              </Link>
            </div>
          ) : !data ? null : (
            <div className="row gy-4">
              <div className="col-lg-4">
                <aside className="widget widget-contact">
                  <h5 className="mb-3">{data.customer.name}</h5>
                  {/* Split the way it is asked about at the counter: the old
                      balance first, then what has been taken this month. */}
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Earlier months due</span>
                    <strong>{formatPrice(data.summary.previousDue)}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">{data.currentMonth.label}</span>
                    <strong>
                      {formatPrice(data.summary.currentMonthDue)}
                      <span className="text-muted fw-normal small">
                        {" "}
                        of {formatPrice(data.summary.currentMonthBilled)}
                      </span>
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted">Paid so far</span>
                    <strong>{formatPrice(data.summary.totalPaid)}</strong>
                  </div>
                  <hr />
                  <div className="d-flex justify-content-between mb-3">
                    <span>You owe</span>
                    <strong className="text-primary fs-5">{formatPrice(data.summary.outstanding)}</strong>
                  </div>

                  {data.summary.outstanding > 0 ? (
                    <form onSubmit={pay}>
                      <label className="form-label small">Pay an amount</label>
                      <input
                        className="form-control mb-2"
                        inputMode="decimal"
                        placeholder={String(data.summary.outstanding)}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                      <button type="submit" className="btn btn-primary w-100" disabled={paying}>
                        {paying ? "Starting…" : "Pay now"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-primary w-100 mt-2"
                        onClick={() => setAmount(String(data.summary.outstanding))}
                      >
                        Pay full {formatPrice(data.summary.outstanding)}
                      </button>
                    </form>
                  ) : (
                    <p className="text-success mb-0">You&apos;re all settled. Thank you!</p>
                  )}
                </aside>
              </div>

              <div className="col-lg-8">
                <h5 className="mb-3">Month by month</h5>
                {data.months.length === 0 ? (
                  <p className="text-muted">Nothing recorded yet.</p>
                ) : (
                  <div className="table-responsive mb-4">
                    <table className="table align-middle">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Items</th>
                          <th>Billed</th>
                          <th>Paid</th>
                          <th>Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.months.map((m) => (
                          <tr key={m.monthKey}>
                            <td>{m.label}</td>
                            <td>{m.entries}</td>
                            <td>{formatPrice(m.billed)}</td>
                            <td>{formatPrice(m.paid)}</td>
                            <td className={m.outstanding > 0 ? "text-primary fw-bold" : "text-success"}>
                              {m.outstanding > 0 ? formatPrice(m.outstanding) : "Paid"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <h5 className="mb-3">What you took</h5>
                {data.deliveries.length === 0 ? (
                  <p className="text-muted mb-4">No entries yet.</p>
                ) : (
                  <div className="table-responsive mb-4">
                    <table className="table align-middle">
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
                              {d.items
                                .map((i) => `${i.name} ${i.qty}${i.unit ?? ""} × ${formatPrice(i.rate)}`)
                                .join(", ")}
                            </td>
                            <td>{formatPrice(d.totalAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <h5 className="mb-3">Your payments</h5>
                {data.payments.length === 0 ? (
                  <p className="text-muted">No payments recorded yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle">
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
                            <td className="text-capitalize">{p.method}</td>
                            <td className={p.status === "success" ? "text-success" : "text-muted"}>
                              {p.status === "success" ? "Received" : p.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
