"use client";

import Link from "next/link";
import React, { useState } from "react";
import { formatDate, initials, kes } from "@/lib/format";
import type { AgencySettings, TenantAccount } from "@/lib/types";
import {
  Badge,
  Icon,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/ui";

export default function TenantPortal({
  initialSettings,
}: {
  initialSettings: AgencySettings;
}) {
  const [settings, setSettings] = useState<AgencySettings>(initialSettings);
  const [query, setQuery] = useState("");
  const [account, setAccount] = useState<TenantAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [submitBusy, setSubmitBusy] = useState(false);

  async function lookup(value?: string) {
    const q = (value ?? query).trim();
    setError("");
    setNotice("");
    if (!q) {
      setError("Enter your phone number, national ID or full name.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/tenant/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: TenantAccount;
        error?: string;
      };
      if (!response.ok || !json.ok || !json.data) {
        setAccount(null);
        setError(json.error ?? "We could not find that tenancy.");
        return;
      }
      setAccount(json.data);
      setSettings(json.data.settings);
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest() {
    if (!account) return;
    setError("");
    setNotice("");
    if (!title.trim()) {
      setError("Add a short title describing the issue.");
      return;
    }
    setSubmitBusy(true);
    try {
      const response = await fetch("/api/tenant/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tenantId: account.tenant.id,
          title,
          details,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "Could not submit the request.");
        return;
      }
      setNotice(json.message ?? "Request submitted.");
      setTitle("");
      setDetails("");
      const refreshQuery =
        account.tenant.phone || account.tenant.idNumber || account.tenant.name;
      const refreshed = await fetch("/api/tenant/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: refreshQuery }),
      });
      const refreshedJson = (await refreshed.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: TenantAccount;
      };
      if (refreshed.ok && refreshedJson.ok && refreshedJson.data) {
        setAccount(refreshedJson.data);
      }
    } catch {
      setError("Network error — please try again.");
    } finally {
      setSubmitBusy(false);
    }
  }

  const tenant = account?.tenant;
  const notices = (account?.notices ?? []).filter((r) => r.type === "notice");
  const mine = (account?.notices ?? []).filter((r) => r.type === "request");

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 bg-[#062c1e] text-emerald-50 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-800/80 text-sm font-bold text-white">
            {initials(settings.agencyName)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              {settings.agencyName}
            </div>
            <div className="truncate text-[11px] text-emerald-200/80">
              Tenant portal · {settings.agencyCode}
            </div>
          </div>
          <Link
            href="/"
            className="ml-auto hidden rounded-lg bg-emerald-900/60 px-3 py-1.5 text-xs font-medium text-emerald-100 hover:bg-emerald-900 sm:block"
          >
            Agency workspace
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {!account ? (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Check your rent account
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Verify your tenancy to see your balance, payment history, notices and to
                report a maintenance issue — no password needed.
              </p>
            </div>

            <form
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              onSubmit={(e) => {
                e.preventDefault();
                void lookup();
              }}
            >
              <label className="block text-xs font-medium text-slate-600">
                Phone number, national ID or full name
                <div className="mt-1.5">
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="+2547… / 28471920 / Grace Wanjiku"
                    className={inputCls}
                  />
                </div>
              </label>
              {error && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
              <button type="submit" disabled={busy} className={`${btnPrimaryCls} mt-4 w-full`}>
                {busy ? "Verifying…" : "View my account"}
              </button>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span>Demo tenant:</span>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("+254712345678");
                    void lookup("+254712345678");
                  }}
                  className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  +254712345678 (Grace Wanjiku)
                </button>
              </div>
            </form>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: "M3 7h18v10H3zM3 11h18M7 15h3",
                  title: "Rent balance",
                  body: "See what you owe and every payment already received.",
                },
                {
                  icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
                  title: "Notices",
                  body: "Water, power and inspection notices from your caretaker.",
                },
                {
                  icon: "M12 20h9M4 20h4l10-10-4-4L4 16v4z",
                  title: "Report an issue",
                  body: "Send a repair request straight to the office queue.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-[#062c1e]">
                    <Icon d={card.icon} className="h-4 w-4" />
                  </div>
                  <div className="mt-2 text-sm font-semibold text-slate-900">
                    {card.title}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-[#062c1e] text-base font-semibold text-white">
                  {initials(tenant?.name ?? "")}
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                    {tenant?.name}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {tenant?.plotName} · Unit {tenant?.unitNumber} · moved in{" "}
                    {formatDate(tenant?.moveInDate)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAccount(null);
                  setQuery("");
                  setError("");
                  setNotice("");
                }}
                className={btnSecondaryCls}
              >
                Switch account
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div
                className={`rounded-2xl p-4 text-white shadow-sm sm:col-span-2 ${
                  (tenant?.balance ?? 0) > 0
                    ? "bg-gradient-to-br from-[#7f1d1d] to-[#b91c1c]"
                    : "bg-gradient-to-br from-[#062c1e] to-[#0f5b3f]"
                }`}
              >
                <div className="text-xs font-medium uppercase tracking-wide text-white/70">
                  {(tenant?.balance ?? 0) > 0 ? "Balance due" : "Rent account"}
                </div>
                <div className="mt-1 text-3xl font-semibold tracking-tight">
                  {(tenant?.balance ?? 0) > 0 ? kes(tenant?.balance ?? 0) : "Fully cleared"}
                </div>
                <div className="mt-1 text-xs text-white/75">
                  {(tenant?.balance ?? 0) > 0
                    ? `Monthly rent ${kes(tenant?.rent ?? 0)} · pay to clear your balance`
                    : `Monthly rent ${kes(tenant?.rent ?? 0)} · thank you for paying on time`}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-medium text-slate-500">Paid to date</div>
                <div className="mt-1 text-xl font-semibold text-emerald-800">
                  {kes(tenant?.totalPaid ?? 0)}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {account?.payments.length ?? 0} payment
                  {(account?.payments.length ?? 0) === 1 ? "" : "s"} received
                </div>
              </div>
            </div>

            {(settings.tillNumber || settings.paybill || settings.billingPhone) && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-semibold text-slate-900">How to pay</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {settings.tillNumber && (
                    <div className="rounded-xl bg-emerald-50/70 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-emerald-700/70">
                        M-Pesa till
                      </div>
                      <div className="font-mono text-base font-semibold text-emerald-900">
                        {settings.tillNumber}
                      </div>
                      <div className="text-[11px] text-emerald-800/70">
                        {settings.tillName || settings.agencyName}
                      </div>
                    </div>
                  )}
                  {settings.paybill && (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-slate-400">
                        Paybill
                      </div>
                      <div className="font-mono text-base font-semibold text-slate-800">
                        {settings.paybill}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Account: {tenant?.unitNumber} · {tenant?.name?.split(" ")[0]}
                      </div>
                    </div>
                  )}
                  {settings.billingPhone && (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-[11px] uppercase tracking-wide text-slate-400">
                        Billing line
                      </div>
                      <div className="font-mono text-base font-semibold text-slate-800">
                        {settings.billingPhone}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Send your confirmation message here.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Notices for you
                </h2>
                {notices.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500">
                    No notices right now. You are all caught up.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-3">
                    {notices.map((n) => (
                      <li
                        key={n.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-slate-900">
                            {n.title}
                          </div>
                          <span className="whitespace-nowrap text-[11px] text-slate-400">
                            {formatDate(n.date)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {n.details}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  My payments
                </h2>
                {(account?.payments.length ?? 0) === 0 ? (
                  <p className="py-4 text-xs text-slate-500">
                    No payments recorded yet. Pay via M-Pesa and share the confirmation
                    message.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-100">
                    {(account?.payments ?? []).map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-800">
                            {formatDate(p.paidOn)}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">
                            {String(p.method).toUpperCase()}
                            {p.reference ? ` · ${p.reference}` : ""}
                          </div>
                        </div>
                        <div className="whitespace-nowrap text-sm font-semibold text-emerald-800">
                          {kes(p.amount)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Report a maintenance issue
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Your request goes straight to the caretaker queue in the agency workspace.
              </p>
              <form
                className="mt-3 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitRequest();
                }}
              >
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Leaking kitchen tap"
                  className={inputCls}
                />
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  placeholder="Add details — when it started and where exactly."
                  className={inputCls}
                />
                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}
                {notice && (
                  <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
                    {notice}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitBusy}
                  className={`${btnPrimaryCls} w-full sm:w-auto`}
                >
                  {submitBusy ? "Sending…" : "Send request"}
                </button>
              </form>

              {mine.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Your requests
                  </h3>
                  <ul className="mt-2 divide-y divide-slate-100">
                    {mine.slice(0, 6).map((r) => (
                      <li
                        key={r.id}
                        className="flex items-start justify-between gap-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-800">
                            {r.title}
                          </div>
                          {r.details && (
                            <div className="text-xs leading-relaxed text-slate-500">
                              {r.details}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge tone={r.status === "resolved" ? "emerald" : "amber"}>
                            {r.status}
                          </Badge>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(r.date)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-4xl px-4 pb-10 text-center text-[11px] text-slate-400">
        {settings.poweredBy} · tenant portal
      </footer>
    </div>
  );
}
