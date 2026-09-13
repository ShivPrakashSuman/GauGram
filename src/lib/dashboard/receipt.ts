import { formatPrice } from "@/lib/utils";

export interface ReceiptLine {
  name: string;
  qty: number;
  unit?: string;
  rate: number;
  amount: number;
}

export interface Receipt {
  orderNumber: string;
  createdAt?: string;
  customerName?: string;
  onKhata?: boolean;
  paymentMethod?: string;
  lines: ReceiptLine[];
  subtotal?: number;
  gst?: number;
  discount?: number;
  total: number;
  tendered?: number;
  change?: number;
  /** Public settings — business name, address, phone, GST number. */
  shop?: Record<string, unknown>;
}

const text = (value: unknown, fallback = "") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

const escape = (value: string) =>
  value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Prints a counter slip.
 *
 * Rendered into its own window rather than the dashboard page: a till receipt is
 * 58mm of monospace on thermal paper, and nothing about the dashboard's styling
 * survives that. The window closes itself once the print dialog is done with it.
 */
export function printReceipt(receipt: Receipt) {
  const shop = receipt.shop ?? {};
  const name = text(shop.business_name, "GauGram");
  const address = text(shop.company_address) || text(shop.store_location);
  const phone = text(shop.support_phone);
  const gstNumber = text(shop.gst_number);
  const when = receipt.createdAt ? new Date(receipt.createdAt) : new Date();

  const row = (left: string, right: string, bold = false) =>
    `<div class="row${bold ? " bold" : ""}"><span>${escape(left)}</span><span>${escape(right)}</span></div>`;

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>${escape(receipt.orderNumber)}</title>
<style>
  @page { size: 58mm auto; margin: 4mm; }
  body { font: 12px/1.45 ui-monospace, "Courier New", monospace; color: #000; margin: 0; }
  h1 { font-size: 15px; margin: 0 0 2px; text-align: center; }
  .muted { color: #444; text-align: center; font-size: 11px; margin: 0; }
  .rule { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; gap: 8px; }
  .row.bold { font-weight: 700; font-size: 13px; }
  .line-name { margin-top: 4px; }
  .foot { text-align: center; margin-top: 8px; font-size: 11px; }
  @media screen { body { max-width: 320px; margin: 24px auto; } }
</style></head>
<body>
  <h1>${escape(name)}</h1>
  ${address ? `<p class="muted">${escape(address)}</p>` : ""}
  ${phone ? `<p class="muted">Ph: ${escape(phone)}</p>` : ""}
  ${gstNumber ? `<p class="muted">GSTIN: ${escape(gstNumber)}</p>` : ""}
  <div class="rule"></div>
  ${row("Bill", receipt.orderNumber)}
  ${row("Date", when.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}
  ${receipt.customerName ? row("Customer", receipt.customerName) : ""}
  <div class="rule"></div>
  ${receipt.lines
    .map(
      (l) =>
        `<div class="line-name">${escape(l.name)}</div>` +
        row(`${l.qty} ${l.unit ?? ""} × ${formatPrice(l.rate)}`.trim(), formatPrice(l.amount))
    )
    .join("")}
  <div class="rule"></div>
  ${receipt.subtotal !== undefined ? row("Subtotal", formatPrice(receipt.subtotal)) : ""}
  ${receipt.gst ? row("GST", formatPrice(receipt.gst)) : ""}
  ${receipt.discount ? row("Discount", `- ${formatPrice(receipt.discount)}`) : ""}
  ${row("TOTAL", formatPrice(receipt.total), true)}
  ${row("Payment", receipt.onKhata ? "On khata (pay later)" : receipt.paymentMethod ?? "Cash")}
  ${receipt.tendered ? row("Cash", formatPrice(receipt.tendered)) : ""}
  ${receipt.change !== undefined && receipt.change >= 0 && receipt.tendered ? row("Change", formatPrice(receipt.change)) : ""}
  <div class="rule"></div>
  <p class="foot">${receipt.onKhata ? "Added to your monthly account" : "Thank you — please visit again"}</p>
</body></html>`;

  const win = window.open("", "_blank", "width=380,height=640");
  if (!win) {
    // Pop-ups blocked; the caller's toast is the wrong place to explain this.
    alert("Allow pop-ups for this site to print receipts.");
    return;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  // Give the layout a tick to settle, or Safari prints a blank sheet.
  setTimeout(() => {
    win.print();
    win.close();
  }, 250);
}
