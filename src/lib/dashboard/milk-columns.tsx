"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { MilkCollectionRow } from "./entities";
import { formatDate, formatPrice } from "@/lib/utils";

export const isFixedEntry = (row: MilkCollectionRow) => row.pricingType === "fixed";

/** How the rate reads depends on what it prices: a litre, or a FAT point. */
export function rateLabel(row: MilkCollectionRow) {
  const rate = Number(row.ratePerLiter) || 0;
  if (!rate) return "—";
  return isFixedEntry(row) ? `${formatPrice(rate)}/L` : `${formatPrice(rate)}/FAT`;
}

const dash = <span className="text-gray-600">—</span>;

/**
 * Builds the collection table's columns from the entries actually in front of
 * you.
 *
 * Milk bought at a fixed price per litre has no FAT or SNF reading — those
 * columns were still shown, empty, for every such row. So a table of fixed-price
 * entries drops them entirely, a table of FAT/SNF entries keeps them, and a
 * mixed month shows both plus a type column, with each row filled in the way it
 * was actually entered.
 */
export function milkCollectionColumns(
  rows: MilkCollectionRow[],
  options: {
    showNumber?: boolean;
    showFarmer?: boolean;
    actions?: ColumnDef<MilkCollectionRow, unknown>;
  } = {}
): ColumnDef<MilkCollectionRow, unknown>[] {
  const hasFat = rows.some((r) => !isFixedEntry(r));
  const hasFixed = rows.some((r) => isFixedEntry(r));
  const mixed = hasFat && hasFixed;

  const columns: ColumnDef<MilkCollectionRow, unknown>[] = [];

  if (options.showNumber) columns.push({ accessorKey: "collectionNumber", header: "#" });

  if (options.showFarmer) {
    columns.push({
      id: "farmer",
      header: "Farmer",
      cell: ({ row }) =>
        typeof row.original.farmer === "object" && row.original.farmer?.name
          ? row.original.farmer.name
          : dash,
    });
  }

  columns.push({
    accessorKey: "collectionDate",
    header: "Date",
    cell: ({ getValue }) => (getValue() ? formatDate(getValue() as string) : dash),
  });

  columns.push({
    accessorKey: "session",
    header: "Session",
    cell: ({ getValue }) => <span className="capitalize">{(getValue() as string) || "—"}</span>,
  });

  if (mixed) {
    columns.push({
      id: "pricingType",
      header: "Type",
      cell: ({ row }) => (
        <span className={isFixedEntry(row.original) ? "dash-badge" : "dash-badge dash-badge-warning"}>
          {isFixedEntry(row.original) ? "Fixed" : "FAT/SNF"}
        </span>
      ),
    });
  }

  columns.push({
    accessorKey: "quantity",
    header: "Qty (L)",
    cell: ({ getValue }) => (Number(getValue()) || 0).toFixed(1),
  });

  if (hasFat) {
    columns.push({
      accessorKey: "fatPercentage",
      header: "Fat %",
      cell: ({ row }) =>
        isFixedEntry(row.original) || !row.original.fatPercentage ? dash : row.original.fatPercentage,
    });
    columns.push({
      accessorKey: "snf",
      header: "SNF",
      cell: ({ row }) => (isFixedEntry(row.original) || !row.original.snf ? dash : row.original.snf),
    });
  }

  columns.push({
    id: "rate",
    header: "Rate",
    cell: ({ row }) => rateLabel(row.original),
  });

  columns.push({
    accessorKey: "totalAmount",
    header: "Amount",
    cell: ({ row }) => {
      const amount = Number(row.original.totalAmount) || 0;
      // A zero amount is not a real price — it means the entry was saved before
      // the rate was recorded, and it needs fixing rather than quietly reading
      // as free milk.
      if (!amount) return <span className="text-amber-400">Rate missing</span>;
      return <span className="font-medium">{formatPrice(amount)}</span>;
    },
  });

  columns.push({
    accessorKey: "isPaid",
    header: "Status",
    cell: ({ getValue }) => (
      <span className={getValue() ? "text-green-400" : "text-amber-400"}>
        {getValue() ? "Paid" : "Unpaid"}
      </span>
    ),
  });

  if (options.actions) columns.push(options.actions);

  return columns;
}
