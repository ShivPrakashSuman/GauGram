"use client";

import { toDateInput } from "@/lib/utils";

export interface DateRange {
  from: string;
  to: string;
}

const startOfMonth = (offset = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + offset, 1);
};

const endOfMonth = (offset = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + offset + 1, 0);
};

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

/** The windows an owner actually asks for, in the order they ask for them. */
export const RANGE_PRESETS: { key: string; label: string; range: () => DateRange }[] = [
  {
    key: "this-month",
    label: "This month",
    range: () => ({ from: toDateInput(startOfMonth()), to: toDateInput() }),
  },
  {
    key: "last-month",
    label: "Last month",
    range: () => ({ from: toDateInput(startOfMonth(-1)), to: toDateInput(endOfMonth(-1)) }),
  },
  {
    key: "last-30",
    label: "Last 30 days",
    range: () => ({ from: toDateInput(daysAgo(29)), to: toDateInput() }),
  },
  {
    key: "this-year",
    label: "This year",
    range: () => ({ from: toDateInput(new Date(new Date().getFullYear(), 0, 1)), to: toDateInput() }),
  },
];

export function defaultRange(): DateRange {
  return RANGE_PRESETS[0].range();
}

/** Human summary of the window, e.g. "1 Sep – 9 Sep 2026 · 9 days". */
export function describeRange({ from, to }: DateRange) {
  if (!from || !to) return "";
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
  const fmt = (d: Date, withYear: boolean) =>
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
  return `${fmt(start, start.getFullYear() !== end.getFullYear())} – ${fmt(end, true)} · ${days} day${days === 1 ? "" : "s"}`;
}

interface RangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  /** Extra controls (export, print) shown on the same row. */
  children?: React.ReactNode;
}

export function RangePicker({ value, onChange, children }: RangePickerProps) {
  const activePreset = RANGE_PRESETS.find((p) => {
    const r = p.range();
    return r.from === value.from && r.to === value.to;
  })?.key;

  return (
    <div className="dash-card mb-4">
      <div className="flex flex-wrap gap-2 items-end">
        {RANGE_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={activePreset === p.key ? "dash-btn-primary text-sm" : "dash-btn-ghost text-sm"}
            onClick={() => onChange(p.range())}
          >
            {p.label}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap gap-2 items-end">
          <div>
            <label className="dash-label">From</label>
            <input
              type="date"
              className="dash-input"
              max={value.to || undefined}
              value={value.from}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
            />
          </div>
          <div>
            <label className="dash-label">To</label>
            <input
              type="date"
              className="dash-input"
              min={value.from || undefined}
              value={value.to}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
            />
          </div>
          {children}
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2">{describeRange(value)}</p>
    </div>
  );
}
