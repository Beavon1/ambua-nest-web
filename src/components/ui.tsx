"use client";

import React from "react";
import type { View } from "@/lib/types";

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#062c1e] focus:ring-2 focus:ring-[#062c1e]/20 disabled:bg-slate-50 disabled:text-slate-400";
export const selectCls = `${inputCls} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%2364748b" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>')] bg-[length:16px_16px] bg-[right_0.6rem_center] bg-no-repeat pr-9`;
export const btnPrimaryCls =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#062c1e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0a3d2a] disabled:cursor-not-allowed disabled:opacity-60";
export const btnSecondaryCls =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60";
export const btnGhostCls =
  "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-[#062c1e] transition hover:bg-emerald-50 disabled:opacity-50";

export const NAV: { id: View; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10" },
  { id: "properties", label: "Plots & Units", icon: "M4 21V5l8-3 8 3v16M9 21v-5h6v5M9 9h.01M15 9h.01M9 13h.01M15 13h.01" },
  { id: "tenants", label: "Tenants", icon: "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0" },
  { id: "payments", label: "Payments Ledger", icon: "M3 7h18v10H3zM3 11h18M7 15h3" },
  { id: "requests", label: "Requests & Notices", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
  { id: "settings", label: "Branding & Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" },
];

export function Icon({
  d,
  className = "h-[18px] w-[18px]",
}: {
  d: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const TONES = {
  slate: "text-slate-900",
  emerald: "text-emerald-800",
  red: "text-red-600",
  amber: "text-amber-600",
} as const;

export function KpiCard({
  label,
  value,
  hint,
  tone = "slate",
  progress,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: keyof typeof TONES;
  progress?: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-500">{label}</div>
        {tone === "red" && (
          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-600">
            Action
          </span>
        )}
      </div>
      <div className={`mt-1 truncate text-xl font-semibold ${TONES[tone]}`}>
        {value}
      </div>
      <div className="mt-0.5 truncate text-xs text-slate-400">{hint}</div>
      {typeof progress === "number" && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#062c1e] transition-all"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
  onAction,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          {title}
        </h2>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {action && onAction && (
          <button type="button" onClick={onAction} className={btnPrimaryCls}>
            {action}
          </button>
        )}
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "emerald" | "amber" | "red" | "blue";
}) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-50 text-emerald-800",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-600",
    blue: "bg-sky-50 text-sky-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function DataTable({
  head,
  isEmpty,
  empty,
  children,
  footer,
}: {
  head: string[];
  isEmpty: boolean;
  empty: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              {head.map((h) => (
                <th key={h} className="whitespace-nowrap px-3 py-2.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          {!isEmpty && <tbody className="divide-y divide-slate-100">{children}</tbody>}
        </table>
      </div>
      {isEmpty && (
        <div className="px-4 py-8 text-center text-sm text-slate-500">{empty}</div>
      )}
      {footer && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
}

export function FormShell({
  error,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
  children,
}: {
  error?: string;
  busy: boolean;
  submitLabel: string;
  onSubmit: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className={btnSecondaryCls}>
          Cancel
        </button>
        <button type="submit" disabled={busy} className={btnPrimaryCls}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-xs font-medium text-slate-600 ${className}`}>
      {label}
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}
