"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { postApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardProduct } from "@/lib/dashboard/types";
import { formatPrice, getApiErrorMessage } from "@/lib/utils";

type Tab = "pos" | "quick";

const PAYMENT_METHODS = ["Cash", "UPI", "COD", "Online"];

interface CartLine {
  product: DashboardProduct;
  qty: number;
}

const today = () => new Date().toISOString().slice(0, 10);

export default function PosPage() {
  const [tab, setTab] = useState<Tab>("pos");

  // ---- shared product catalog ----
  const [products, setProducts] = useState<DashboardProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");

  // ---- POS cart ----
  const [cart, setCart] = useState<CartLine[]>([]);
  const [posPayment, setPosPayment] = useState("Cash");
  const [posDiscount, setPosDiscount] = useState(0);
  const [posDate, setPosDate] = useState(today());
  const [posNote, setPosNote] = useState("");
  const [savingPos, setSavingPos] = useState(false);

  // ---- Quick daily sale ----
  const [quickAmount, setQuickAmount] = useState("");
  const [quickPayment, setQuickPayment] = useState("Cash");
  const [quickDate, setQuickDate] = useState(today());
  const [quickNote, setQuickNote] = useState("");
  const [savingQuick, setSavingQuick] = useState(false);

  useEffect(() => {
    (async () => {
      setLoadingProducts(true);
      try {
        const { items } = await fetchDashboardList<DashboardProduct>("/products", {
          limit: 300,
          status: "active",
        });
        setProducts(items);
      } catch {
        setProducts([]);
      } finally {
        setLoadingProducts(false);
      }
    })();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.sku ?? "").toLowerCase().includes(q)
        )
      : products;
    return list.slice(0, 50);
  }, [products, search]);

  function addToCart(product: DashboardProduct) {
    setCart((prev) => {
      const existing = prev.find((l) => l.product._id === product._id);
      const stock = product.stockQty ?? 0;
      if (existing) {
        if (existing.qty + 1 > stock) {
          toast.error(`Only ${stock} in stock for ${product.name}`);
          return prev;
        }
        return prev.map((l) =>
          l.product._id === product._id ? { ...l, qty: l.qty + 1 } : l
        );
      }
      if (stock <= 0) {
        toast.error(`${product.name} is out of stock`);
        return prev;
      }
      return [...prev, { product, qty: 1 }];
    });
  }

  function setQty(id: string, qty: number) {
    setCart((prev) =>
      prev.flatMap((l) => {
        if (l.product._id !== id) return [l];
        if (qty <= 0) return [];
        const stock = l.product.stockQty ?? 0;
        if (qty > stock) {
          toast.error(`Only ${stock} in stock for ${l.product.name}`);
          return [{ ...l, qty: stock }];
        }
        return [{ ...l, qty }];
      })
    );
  }

  const posTotals = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    for (const { product, qty } of cart) {
      const amount = (product.sellingPrice || 0) * qty;
      subtotal += amount;
      gst += (amount * (product.gstPercent || 0)) / 100;
    }
    const total = Math.max(0, subtotal + gst - (Number(posDiscount) || 0));
    return { subtotal, gst, total };
  }, [cart, posDiscount]);

  async function savePos() {
    if (cart.length === 0) {
      toast.error("Add at least one product");
      return;
    }
    setSavingPos(true);
    try {
      await postApi("/orders/pos", {
        items: cart.map((l) => ({ productId: l.product._id, qty: l.qty })),
        paymentMethod: posPayment,
        discount: Number(posDiscount) || 0,
        saleDate: posDate || undefined,
        notes: posNote || undefined,
      });
      toast.success(`Sale of ${formatPrice(posTotals.total)} recorded`);
      // reset + refresh stock
      setCart([]);
      setPosDiscount(0);
      setPosNote("");
      const { items } = await fetchDashboardList<DashboardProduct>("/products", {
        limit: 300,
        status: "active",
      });
      setProducts(items);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not record sale"));
    } finally {
      setSavingPos(false);
    }
  }

  async function saveQuick() {
    const amount = Number(quickAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a sale amount greater than 0");
      return;
    }
    setSavingQuick(true);
    try {
      await postApi("/orders/counter", {
        amount,
        paymentMethod: quickPayment,
        saleDate: quickDate || undefined,
        notes: quickNote || undefined,
      });
      toast.success(`Daily sale of ${formatPrice(amount)} added to revenue`);
      setQuickAmount("");
      setQuickNote("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not record sale"));
    } finally {
      setSavingQuick(false);
    }
  }

  return (
    <DashboardShell title="New Sale">
      <div className="flex gap-2 mb-4">
        <button
          type="button"
          className={tab === "pos" ? "dash-btn-primary text-sm" : "dash-btn-ghost text-sm"}
          onClick={() => setTab("pos")}
        >
          Product Sale (POS)
        </button>
        <button
          type="button"
          className={tab === "quick" ? "dash-btn-primary text-sm" : "dash-btn-ghost text-sm"}
          onClick={() => setTab("quick")}
        >
          Quick Daily Sale
        </button>
      </div>

      {tab === "pos" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Product picker */}
          <div className="dash-card">
            <label className="dash-label">Search products</label>
            <input
              className="dash-input mb-3"
              placeholder="Type product name or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="max-h-[420px] overflow-y-auto divide-y divide-white/5">
              {loadingProducts ? (
                <p className="text-gray-400 text-sm py-6 text-center">Loading products…</p>
              ) : filteredProducts.length === 0 ? (
                <p className="text-gray-400 text-sm py-6 text-center">No products found.</p>
              ) : (
                filteredProducts.map((p) => {
                  const stock = p.stockQty ?? 0;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      disabled={stock <= 0}
                      onClick={() => addToCart(p)}
                      className="w-full flex items-center justify-between py-2 px-1 text-left hover:bg-white/5 rounded disabled:opacity-40"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{p.name}</span>
                        <span className="text-xs text-gray-500">
                          {formatPrice(p.sellingPrice)} · {stock} {p.unit ?? ""} in stock
                        </span>
                      </span>
                      <span className="text-[#ff5917] text-lg shrink-0">+</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Cart */}
          <div className="dash-card flex flex-col">
            <h3 className="text-sm font-semibold mb-2">Cart ({cart.length})</h3>
            <div className="flex-1 max-h-[300px] overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-gray-400 text-sm py-6 text-center">
                  Click products to add them here.
                </p>
              ) : (
                cart.map((l) => (
                  <div key={l.product._id} className="flex items-center gap-2 py-2 border-b border-white/5">
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-sm">{l.product.name}</span>
                      <span className="text-xs text-gray-500">
                        {formatPrice(l.product.sellingPrice)} each
                      </span>
                    </span>
                    <input
                      type="number"
                      min={1}
                      className="dash-input w-16 text-center"
                      value={l.qty}
                      onChange={(e) => setQty(l.product._id, Number(e.target.value))}
                    />
                    <span className="w-20 text-right text-sm">
                      {formatPrice((l.product.sellingPrice || 0) * l.qty)}
                    </span>
                    <button
                      type="button"
                      className="text-red-400 text-lg px-1"
                      onClick={() => setQty(l.product._id, 0)}
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span>{formatPrice(posTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>GST</span>
                <span>{formatPrice(posTotals.gst)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="dash-label">Discount</label>
                  <input
                    type="number"
                    min={0}
                    className="dash-input"
                    value={posDiscount}
                    onChange={(e) => setPosDiscount(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="dash-label">Payment</label>
                  <select
                    className="dash-input"
                    value={posPayment}
                    onChange={(e) => setPosPayment(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="dash-label">Sale date</label>
                  <input
                    type="date"
                    max={today()}
                    className="dash-input"
                    value={posDate}
                    onChange={(e) => setPosDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="dash-label">Note</label>
                  <input
                    className="dash-input"
                    value={posNote}
                    onChange={(e) => setPosNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-white/10">
                <span>Total</span>
                <span className="text-green-400">{formatPrice(posTotals.total)}</span>
              </div>
              <button
                type="button"
                className="dash-btn-primary w-full mt-2"
                disabled={savingPos || cart.length === 0}
                onClick={savePos}
              >
                {savingPos ? "Saving…" : "Save Sale"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="dash-card max-w-md">
          <p className="text-sm text-gray-400 mb-4">
            Record a day&apos;s total counter/cash sales in one entry. This is added
            straight to your revenue &amp; profit/loss — no product-wise details needed.
          </p>
          <form
            className="dash-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              void saveQuick();
            }}
          >
            <div className="col-span-full">
              <label className="dash-label">Total sale amount *</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                className="dash-input"
                placeholder="e.g. 8500"
                value={quickAmount}
                onChange={(e) => setQuickAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="dash-label">Date</label>
              <input
                type="date"
                max={today()}
                className="dash-input"
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
              />
            </div>
            <div>
              <label className="dash-label">Payment</label>
              <select
                className="dash-input"
                value={quickPayment}
                onChange={(e) => setQuickPayment(e.target.value)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="col-span-full">
              <label className="dash-label">Note</label>
              <input
                className="dash-input"
                placeholder="e.g. counter cash sales"
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
              />
            </div>
            <div className="col-span-full">
              <button type="submit" className="dash-btn-primary w-full" disabled={savingQuick}>
                {savingQuick ? "Saving…" : "Add to Revenue"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
