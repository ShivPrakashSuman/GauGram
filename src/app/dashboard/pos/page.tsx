"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { api, fetchApi, postApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardProduct } from "@/lib/dashboard/types";
import type { DashboardCustomer } from "@/lib/dashboard/entities";
import { formatPrice, getApiErrorMessage, toDateInput } from "@/lib/utils";
import { printReceipt, type Receipt } from "@/lib/dashboard/receipt";

type Tab = "pos" | "quick";

const PAYMENT_METHODS = ["Cash", "UPI", "COD", "Online"];
const CASH_NOTES = [50, 100, 200, 500, 2000];

interface CartLine {
  product: DashboardProduct;
  qty: number;
}

interface OrderSummary {
  count: number;
  total: number;
}

interface RecentOrder {
  _id: string;
  orderNumber: string;
  total: number;
  paymentMethod?: string;
  paymentStatus?: string;
  createdAt: string;
  customer?: { name?: string } | string;
  items?: { name?: string; qty?: number; unit?: string; rate?: number; amount?: number }[];
}

const today = () => toDateInput();
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function PosPage() {
  const [tab, setTab] = useState<Tab>("pos");

  // ---- catalogue, customers, shop details ----
  const [products, setProducts] = useState<DashboardProduct[]>([]);
  const [customers, setCustomers] = useState<DashboardCustomer[]>([]);
  const [shop, setShop] = useState<Record<string, unknown>>({});
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // ---- POS cart ----
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [onKhata, setOnKhata] = useState(false);
  const [posPayment, setPosPayment] = useState("Cash");
  const [discountMode, setDiscountMode] = useState<"amount" | "percent">("amount");
  const [discountInput, setDiscountInput] = useState("");
  const [tendered, setTendered] = useState("");
  const [posDate, setPosDate] = useState(today());
  const [posNote, setPosNote] = useState("");
  const [savingPos, setSavingPos] = useState(false);
  const [lastSale, setLastSale] = useState<Receipt | null>(null);

  // ---- Quick daily sale ----
  const [quickAmount, setQuickAmount] = useState("");
  const [quickPayment, setQuickPayment] = useState("Cash");
  const [quickDate, setQuickDate] = useState(today());
  const [quickNote, setQuickNote] = useState("");
  const [savingQuick, setSavingQuick] = useState(false);

  // ---- today's takings ----
  const [posToday, setPosToday] = useState<OrderSummary>({ count: 0, total: 0 });
  const [counterToday, setCounterToday] = useState<OrderSummary>({ count: 0, total: 0 });
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  const loadProducts = useCallback(async () => {
    const { items } = await fetchDashboardList<DashboardProduct>("/products", {
      limit: 300,
      status: "active",
    });
    setProducts(items);
  }, []);

  /** Today's counter takings, both kinds, plus the last few bills to reprint. */
  const loadToday = useCallback(async () => {
    const day = today();
    const [pos, counter] = await Promise.all([
      api.get<{ data: RecentOrder[]; summary: OrderSummary }>("/orders", {
        params: { date: day, channel: "pos", limit: 8, sortBy: "createdAt", sortOrder: "desc" },
      }),
      api.get<{ summary: OrderSummary }>("/orders", {
        params: { date: day, channel: "counter", limit: 1 },
      }),
    ]);
    setPosToday(pos.data.summary ?? { count: 0, total: 0 });
    setCounterToday(counter.data.summary ?? { count: 0, total: 0 });
    setRecent(pos.data.data ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      setLoadingProducts(true);
      try {
        await loadProducts();
      } catch {
        setProducts([]);
      } finally {
        setLoadingProducts(false);
      }
      // None of these are worth blocking the till for.
      fetchDashboardList<DashboardCustomer>("/customers", { limit: 300, status: "active" })
        .then((r) => setCustomers(r.items))
        .catch(() => setCustomers([]));
      fetchApi<Record<string, unknown>>("/settings/public")
        .then(setShop)
        .catch(() => setShop({}));
      loadToday().catch(() => {});
      searchRef.current?.focus();
    })();
  }, [loadProducts, loadToday]);

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const p of products) {
      const name =
        p.categoryName ?? (typeof p.category === "object" ? p.category?.name : undefined);
      if (name) names.add(name);
    }
    return [...names].sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        const name =
          p.categoryName ?? (typeof p.category === "object" ? p.category?.name : undefined);
        if (category && name !== category) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.sku ?? "").toLowerCase().includes(q) ||
          (p.barcode ?? "").toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [products, search, category]);

  const selectedCustomer = customers.find((c) => c._id === customerId);

  function addToCart(product: DashboardProduct, qty = 1) {
    setCart((prev) => {
      const existing = prev.find((l) => l.product._id === product._id);
      const stock = product.stockQty ?? 0;
      const wanted = round2((existing?.qty ?? 0) + qty);
      if (wanted > stock) {
        toast.error(`Only ${stock} ${product.unit ?? ""} left of ${product.name}`.trim());
        return prev;
      }
      if (existing) {
        return prev.map((l) => (l.product._id === product._id ? { ...l, qty: wanted } : l));
      }
      return [...prev, { product, qty }];
    });
  }

  function setQty(id: string, qty: number) {
    setCart((prev) =>
      prev.flatMap((l) => {
        if (l.product._id !== id) return [l];
        const rounded = round2(qty);
        if (rounded <= 0) return [];
        const stock = l.product.stockQty ?? 0;
        if (rounded > stock) {
          toast.error(`Only ${stock} ${l.product.unit ?? ""} left of ${l.product.name}`.trim());
          return [{ ...l, qty: stock }];
        }
        return [{ ...l, qty: rounded }];
      })
    );
  }

  /** Enter on the search box is the scanner's "add": exact code wins, else the top match. */
  function addFromSearch() {
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = products.find(
      (p) => (p.sku ?? "").toLowerCase() === q || (p.barcode ?? "").toLowerCase() === q
    );
    const pick = exact ?? filteredProducts[0];
    if (!pick) {
      toast.error("No product matches that");
      return;
    }
    addToCart(pick);
    setSearch("");
  }

  const totals = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    for (const { product, qty } of cart) {
      const amount = (product.sellingPrice || 0) * qty;
      subtotal += amount;
      gst += (amount * (product.gstPercent || 0)) / 100;
    }
    subtotal = round2(subtotal);
    gst = round2(gst);
    const value = Number(discountInput) || 0;
    const discount = round2(
      discountMode === "percent" ? ((subtotal + gst) * Math.min(100, Math.max(0, value))) / 100 : value
    );
    const total = Math.max(0, round2(subtotal + gst - discount));
    const change = round2((Number(tendered) || 0) - total);
    return { subtotal, gst, discount, total, change };
  }, [cart, discountInput, discountMode, tendered]);

  async function savePos() {
    if (cart.length === 0) {
      toast.error("Add at least one product");
      return;
    }
    if (onKhata && !customerId) {
      toast.error("Pick the customer whose khata this goes on");
      return;
    }
    setSavingPos(true);
    try {
      const order = await postApi<{ orderNumber: string; createdAt: string }>("/orders/pos", {
        items: cart.map((l) => ({ productId: l.product._id, qty: l.qty })),
        paymentMethod: posPayment,
        discount: totals.discount,
        saleDate: posDate || undefined,
        notes: posNote || undefined,
        customer: customerId || undefined,
        onKhata,
      });

      setLastSale({
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        customerName: selectedCustomer?.name,
        onKhata,
        paymentMethod: onKhata ? "On khata" : posPayment,
        lines: cart.map((l) => ({
          name: l.product.name,
          qty: l.qty,
          unit: l.product.unit,
          rate: l.product.sellingPrice || 0,
          amount: round2((l.product.sellingPrice || 0) * l.qty),
        })),
        subtotal: totals.subtotal,
        gst: totals.gst,
        discount: totals.discount,
        total: totals.total,
        tendered: Number(tendered) || undefined,
        change: Number(tendered) ? totals.change : undefined,
        shop,
      });

      toast.success(
        onKhata
          ? `${formatPrice(totals.total)} added to ${selectedCustomer?.name ?? "khata"}`
          : `Sale of ${formatPrice(totals.total)} recorded`
      );

      setCart([]);
      setDiscountInput("");
      setTendered("");
      setPosNote("");
      setOnKhata(false);
      searchRef.current?.focus();
      await Promise.all([loadProducts(), loadToday()]);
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
      await loadToday();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not record sale"));
    } finally {
      setSavingQuick(false);
    }
  }

  function reprint(order: RecentOrder) {
    printReceipt({
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      customerName: typeof order.customer === "object" ? order.customer?.name : undefined,
      onKhata: order.paymentStatus === "pending",
      paymentMethod: order.paymentStatus === "pending" ? "On khata" : order.paymentMethod ?? "Cash",
      lines: (order.items ?? []).map((i) => ({
        name: i.name ?? "",
        qty: i.qty ?? 0,
        unit: i.unit,
        rate: i.rate ?? 0,
        amount: i.amount ?? 0,
      })),
      total: order.total,
      shop,
    });
  }

  return (
    <DashboardShell title="New Sale">
      <div className="grid gap-4 sm:grid-cols-3 mb-4">
        <div className="dash-card">
          <p className="text-xs text-gray-500">Today — counter takings</p>
          <p className="text-2xl font-semibold text-green-400">
            {formatPrice(posToday.total + counterToday.total)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {posToday.count} product bills · {counterToday.count} quick entries
          </p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Cart</p>
          <p className="text-2xl font-semibold">{formatPrice(totals.total)}</p>
          <p className="text-[11px] text-gray-500 mt-1">
            {cart.length} items{onKhata && selectedCustomer ? ` · on ${selectedCustomer.name}'s khata` : ""}
          </p>
        </div>
        <div className="dash-card flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-gray-500">Last bill</p>
            <p className="text-sm font-medium">{lastSale ? lastSale.orderNumber : "—"}</p>
          </div>
          <button
            type="button"
            className="dash-btn-ghost text-sm"
            disabled={!lastSale}
            onClick={() => lastSale && printReceipt(lastSale)}
          >
            Print receipt
          </button>
        </div>
      </div>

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
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Product picker */}
          <div className="dash-card lg:col-span-3">
            <input
              ref={searchRef}
              className="dash-input mb-3"
              placeholder="Scan barcode, or type name / SKU — press Enter to add"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFromSearch();
                }
              }}
            />
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  className={category === "" ? "dash-btn-primary text-xs py-1" : "dash-btn-ghost text-xs py-1"}
                  onClick={() => setCategory("")}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={category === c ? "dash-btn-primary text-xs py-1" : "dash-btn-ghost text-xs py-1"}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            <div className="max-h-[460px] overflow-y-auto grid grid-cols-2 xl:grid-cols-3 gap-2">
              {loadingProducts ? (
                <p className="text-gray-400 text-sm py-6 text-center col-span-full">Loading products…</p>
              ) : filteredProducts.length === 0 ? (
                <p className="text-gray-400 text-sm py-6 text-center col-span-full">No products found.</p>
              ) : (
                filteredProducts.map((p) => {
                  const stock = p.stockQty ?? 0;
                  const low = stock > 0 && stock <= (p.lowStockAlert ?? 5);
                  return (
                    <button
                      key={p._id}
                      type="button"
                      disabled={stock <= 0}
                      onClick={() => addToCart(p)}
                      className="text-left p-3 rounded-lg border border-white/10 hover:border-[#ff5917] hover:bg-white/5 disabled:opacity-40 disabled:hover:border-white/10"
                    >
                      <span className="block text-sm font-medium truncate">{p.name}</span>
                      <span className="block text-[#ff5917] text-sm">{formatPrice(p.sellingPrice)}</span>
                      <span
                        className={`block text-[11px] ${
                          stock <= 0 ? "text-red-400" : low ? "text-amber-400" : "text-gray-500"
                        }`}
                      >
                        {stock <= 0 ? "Out of stock" : `${stock} ${p.unit ?? ""} in stock`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Cart + checkout */}
          <div className="dash-card lg:col-span-2 flex flex-col">
            <div className="grid grid-cols-1 gap-2 mb-3">
              <div>
                <label className="dash-label">Customer</label>
                <select
                  className="dash-input"
                  value={customerId}
                  onChange={(e) => {
                    setCustomerId(e.target.value);
                    if (!e.target.value) setOnKhata(false);
                  }}
                >
                  <option value="">Walk-in customer</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} {c.phone ? `· ${c.phone}` : ""}
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    Outstanding {formatPrice(selectedCustomer.outstanding ?? 0)} ·{" "}
                    <Link
                      href={`/dashboard/customer-ledger/${selectedCustomer._id}`}
                      className="text-[#ff5917]"
                    >
                      open khata
                    </Link>
                  </p>
                )}
              </div>
              <label
                className={`flex items-center gap-2 text-sm ${customerId ? "" : "opacity-50"}`}
                title={customerId ? "" : "Pick a customer first"}
              >
                <input
                  type="checkbox"
                  checked={onKhata}
                  disabled={!customerId}
                  onChange={(e) => setOnKhata(e.target.checked)}
                />
                Put on khata (pay later)
              </label>
            </div>

            <div className="flex-1 max-h-[280px] overflow-y-auto border-t border-white/10 pt-2">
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
                        {formatPrice(l.product.sellingPrice)} / {l.product.unit ?? "unit"}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="dash-btn-ghost text-xs px-2"
                      onClick={() => setQty(l.product._id, l.qty - 0.5)}
                      aria-label="Less"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0}
                      step="0.25"
                      className="dash-input w-16 text-center"
                      value={l.qty}
                      onChange={(e) => setQty(l.product._id, Number(e.target.value))}
                    />
                    <button
                      type="button"
                      className="dash-btn-ghost text-xs px-2"
                      onClick={() => setQty(l.product._id, l.qty + 0.5)}
                      aria-label="More"
                    >
                      +
                    </button>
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
                <span>{formatPrice(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>GST</span>
                <span>{formatPrice(totals.gst)}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="dash-label">
                    Discount
                    <button
                      type="button"
                      className="ml-2 text-[#ff5917] text-xs"
                      onClick={() => setDiscountMode((m) => (m === "amount" ? "percent" : "amount"))}
                    >
                      {discountMode === "amount" ? "₹ · switch to %" : "% · switch to ₹"}
                    </button>
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="dash-input"
                    placeholder={discountMode === "amount" ? "0" : "0%"}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="dash-label">Payment</label>
                  <select
                    className="dash-input"
                    value={onKhata ? "COD" : posPayment}
                    disabled={onKhata}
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

              {totals.discount > 0 && (
                <div className="flex justify-between text-gray-400">
                  <span>Discount</span>
                  <span>− {formatPrice(totals.discount)}</span>
                </div>
              )}

              <div className="flex justify-between text-base font-semibold pt-2 border-t border-white/10">
                <span>Total</span>
                <span className="text-green-400">{formatPrice(totals.total)}</span>
              </div>

              {/* Cash handling: what was handed over, and what goes back. */}
              {!onKhata && posPayment === "Cash" && totals.total > 0 && (
                <div className="rounded-lg border border-white/10 p-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <label className="dash-label mb-0 shrink-0">Cash received</label>
                    <input
                      className="dash-input"
                      inputMode="decimal"
                      placeholder={String(totals.total)}
                      value={tendered}
                      onChange={(e) => setTendered(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="dash-btn-ghost text-xs py-1"
                      onClick={() => setTendered(String(totals.total))}
                    >
                      Exact
                    </button>
                    {CASH_NOTES.filter((n) => n >= totals.total).slice(0, 3).map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="dash-btn-ghost text-xs py-1"
                        onClick={() => setTendered(String(n))}
                      >
                        ₹{n}
                      </button>
                    ))}
                  </div>
                  {Number(tendered) > 0 && (
                    <p className={`text-sm ${totals.change < 0 ? "text-red-400" : "text-green-400"}`}>
                      {totals.change < 0
                        ? `Short by ${formatPrice(-totals.change)}`
                        : `Change to return ${formatPrice(totals.change)}`}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  className="dash-btn-ghost"
                  disabled={cart.length === 0}
                  onClick={() => setCart([])}
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="dash-btn-primary flex-1"
                  disabled={savingPos || cart.length === 0}
                  onClick={savePos}
                >
                  {savingPos ? "Saving…" : onKhata ? "Add to khata" : "Save Sale"}
                </button>
              </div>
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

      {/* Today's bills, so a mistake can be spotted and a slip reprinted. */}
      <div className="dash-card mt-4">
        <h3 className="text-sm font-medium text-gray-400 mb-3">Today&apos;s product bills</h3>
        {recent.length === 0 ? (
          <p className="text-gray-500 text-sm">Nothing sold through the till yet today.</p>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Time</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o._id}>
                    <td className="whitespace-nowrap">{o.orderNumber}</td>
                    <td className="whitespace-nowrap">
                      {new Date(o.createdAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>{(typeof o.customer === "object" ? o.customer?.name : "") || "Walk-in"}</td>
                    <td>{o.items?.length ?? 0}</td>
                    <td className="font-medium">{formatPrice(o.total)}</td>
                    <td>
                      {o.paymentStatus === "pending" ? (
                        <span className="dash-badge dash-badge-warning">On khata</span>
                      ) : (
                        <span className="capitalize">{o.paymentMethod}</span>
                      )}
                    </td>
                    <td>
                      <button type="button" className="dash-btn-ghost text-xs" onClick={() => reprint(o)}>
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
