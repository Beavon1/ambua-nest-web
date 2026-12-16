"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  currentMonthKey,
  formatDate,
  initials,
  kes,
  monthKey,
  todayISO,
} from "@/lib/format";
import type {
  AgencySettings,
  ModalKind,
  Payment,
  RequestNotice,
  Tenant,
  Unit,
  View,
  WorkspaceData,
} from "@/lib/types";
import {
  Badge,
  DataTable,
  Icon,
  KpiCard,
  NAV,
  SectionHeading,
  btnGhostCls,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from "@/components/ui";
import {
  PaymentForm,
  PlotForm,
  RequestForm,
  RestoreBackupModal,
  TenantDetail,
  TenantForm,
  UnitForm,
  type SaveFn,
  type SaveResult,
} from "@/components/forms";

type Toast = { kind: "ok" | "error"; text: string };

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function WorkspaceDashboard({
  initial,
  initialView = "overview",
  userEmail = "workspace@ambuanest.co.ke",
  isPlatform = true,
}: {
  initial: WorkspaceData;
  initialView?: View;
  userEmail?: string;
  isPlatform?: boolean;
}) {
  const [data, setData] = useState<WorkspaceData>(initial);
  const [view, setView] = useState<View>(initialView);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [focusTenantId, setFocusTenantId] = useState<number | null>(null);
  const [presetPaymentTenant, setPresetPaymentTenant] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [lastActionAt, setLastActionAt] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [pwaMessage, setPwaMessage] = useState("");
  const lockRef = useRef(false);

  const { settings, kpis, plots, units, tenants, payments, requests } = data;

  /* ------------------------------ effects ----------------------------- */

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  /* --------------------------- data mutations -------------------------- */

  const mutate: SaveFn = useCallback(async (action, payload) => {
    if (lockRef.current) {
      return { ok: false, error: "An action is still saving. Give it a second." };
    }
    lockRef.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/workspace", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: WorkspaceData;
        message?: string;
        error?: string;
      };
      if (!response.ok || !json.ok) {
        const error =
          typeof json.error === "string"
            ? json.error
            : "The action could not be completed. Please try again.";
        setToast({ kind: "error", text: error });
        return { ok: false, error } satisfies SaveResult;
      }
      if (json.data) setData(json.data);
      setToast({
        kind: "ok",
        text: typeof json.message === "string" ? json.message : "Saved.",
      });
      setLastActionAt(new Date().toLocaleTimeString());
      return { ok: true } satisfies SaveResult;
    } catch {
      const error = "Network error — check your connection and try again.";
      setToast({ kind: "error", text: error });
      return { ok: false, error } satisfies SaveResult;
    } finally {
      lockRef.current = false;
      setBusy(false);
    }
  }, []);

  const saveAndClose: SaveFn = useCallback(
    async (action, payload) => {
      const result = await mutate(action, payload);
      if (result.ok) {
        setModal(null);
        setFocusTenantId(null);
        setPresetPaymentTenant(null);
      }
      return result;
    },
    [mutate],
  );

  const refresh = useCallback(async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/workspace", { cache: "no-store" });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: WorkspaceData;
      };
      if (response.ok && json.ok && json.data) {
        setData(json.data);
        setToast({ kind: "ok", text: "Workspace synced with the database." });
      } else {
        setToast({ kind: "error", text: "Could not refresh the workspace." });
      }
    } catch {
      setToast({ kind: "error", text: "Network error while refreshing." });
    } finally {
      setSyncing(false);
    }
  }, []);

  /* ------------------------------ helpers ------------------------------ */

  const go = (next: View) => {
    setView(next);
    setDrawer(false);
  };

  const openModal = (kind: ModalKind, tenantId?: number) => {
    if (kind === "payment") setPresetPaymentTenant(tenantId ?? null);
    if (kind === "tenantDetail") setFocusTenantId(tenantId ?? null);
    setModal(kind);
  };

  const closeModal = () => {
    setModal(null);
    setFocusTenantId(null);
    setPresetPaymentTenant(null);
  };

  const detailTenant = focusTenantId
    ? tenants.find((t) => t.id === focusTenantId) ?? null
    : null;

  async function handleInstallPwa() {
    setPwaMessage("");
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      setPwaMessage(
        choice.outcome === "accepted"
          ? "App installation started."
          : "Install prompt dismissed. You can also install from your browser menu.",
      );
    } else {
      setPwaMessage(
        "Use your browser menu (⋮ or share icon) → “Install app” or “Add to Home Screen”.",
      );
    }
  }

  const overdue = useMemo(
    () => tenants.filter((t) => t.status === "active" && t.balance > 0),
    [tenants],
  );

  const paymentTenants = useMemo(
    () =>
      [...tenants].sort((a, b) => {
        if (a.status !== b.status) return a.status === "active" ? -1 : 1;
        return b.balance - a.balance;
      }),
    [tenants],
  );

  /* ------------------------------- render ------------------------------ */

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur lg:left-60 lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
            className="-ml-1 rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900">
            {settings.agencyName}
          </h1>
          <span className="hidden rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 sm:inline-block">
            {settings.agencyCode}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={syncing}
            className="hidden items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60 sm:inline-flex"
          >
            <Icon
              d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6"
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            Sync
          </button>
          <a
            href="/api/backup"
            download
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Export JSON
          </a>
          <button
            type="button"
            onClick={() => openModal("backup")}
            className="rounded-md bg-[#062c1e] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#0a3d2a]"
          >
            Restore Backup
          </button>
        </div>
      </header>

      {drawer && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setDrawer(false)}
          role="presentation"
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-40 flex w-60 flex-col bg-[#062c1e] text-emerald-50 transition-transform duration-200 lg:translate-x-0 ${
          drawer ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-emerald-900/80 px-4 py-3.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-800/80 text-sm font-bold text-white">
            {initials(settings.agencyName)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              {settings.agencyName}
            </div>
            <div className="truncate text-[11px] text-emerald-200/75">
              {settings.tagline}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {NAV.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-800/90 text-white shadow-sm"
                    : "text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white"
                }`}
              >
                <Icon d={item.icon} />
                <span className="truncate">{item.label}</span>
                {item.id === "tenants" && kpis.tenantsInArrears > 0 && (
                  <span className="ml-auto rounded-full bg-red-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {kpis.tenantsInArrears}
                  </span>
                )}
              </button>
            );
          })}
          {isPlatform && (
            <Link
              href="/platform"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-emerald-100/80 transition hover:bg-emerald-900/70 hover:text-white"
            >
              <Icon d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z" />
              <span>Platform Console</span>
            </Link>
          )}
        </nav>

        <div className="space-y-1.5 border-t border-emerald-900/80 p-2.5">
          <Link
            href="/tenant"
            className="flex w-full items-center justify-between rounded-lg bg-emerald-900/60 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900"
          >
            <span className="flex items-center gap-2">
              <Icon
                d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"
                className="h-4 w-4"
              />
              Tenant Portal
            </span>
            <span>→</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleInstallPwa()}
            className="flex w-full items-center gap-2 rounded-lg border border-emerald-700/70 bg-[#062c1e] px-3 py-2 text-left text-xs font-semibold text-white hover:bg-emerald-900/80"
          >
            <Icon d="M12 3v12m0 0l-4-4m4 4l4-4M5 20h14" className="h-4 w-4" />
            <span>Install App (PWA)</span>
          </button>
          {pwaMessage && (
            <p className="px-2 pt-0.5 text-[11px] leading-snug text-emerald-200/90">
              {pwaMessage}
            </p>
          )}
          <div className="pt-1">
            <div className="flex items-center gap-1.5 px-2 text-[11px] text-emerald-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live · PostgreSQL
            </div>
            <div className="truncate px-2 pt-1 text-[11px] text-emerald-200/70">
              {userEmail}
            </div>
            <p className="px-2 pt-1 text-[11px] leading-snug text-emerald-200/55">
              {settings.poweredBy}
            </p>
          </div>
        </div>
      </aside>

      <main className="px-4 pb-12 pt-[4.5rem] lg:ml-60 lg:px-6">
        <div className="mx-auto max-w-6xl">
          {lastActionAt && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              <span>
                Workspace saved to the database at <b>{lastActionAt}</b>.
              </span>
              <button
                type="button"
                onClick={() => setLastActionAt(null)}
                className="text-emerald-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {view === "overview" && (
            <OverviewView
              kpis={kpis}
              payments={payments}
              requests={requests}
              overdue={overdue}
              openModal={openModal}
              go={go}
            />
          )}

          {view === "properties" && (
            <PropertiesView
              plots={plots}
              units={units}
              onAddPlot={() => openModal("plot")}
              onAddUnit={() => openModal("unit")}
            />
          )}

          {view === "tenants" && (
            <TenantsView
              tenants={tenants}
              onAddTenant={() => openModal("tenant")}
              onOpenTenant={(id) => openModal("tenantDetail", id)}
              onRecordPayment={(id) => openModal("payment", id)}
            />
          )}

          {view === "payments" && (
            <PaymentsView
              payments={payments}
              kpis={kpis}
              onRecordPayment={() => openModal("payment")}
            />
          )}

          {view === "requests" && (
            <RequestsView
              requests={requests}
              onAddRequest={() => openModal("request")}
              onToggle={(id) => void mutate("toggleRequest", { id })}
              busy={busy}
            />
          )}

          {view === "settings" && (
            <SettingsView
              settings={settings}
              busy={busy}
              kpis={kpis}
              onSave={(values) => mutate("saveSettings", values)}
              onRestore={() => openModal("backup")}
            />
          )}

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-400">
            <span>{settings.poweredBy}</span>
            <span>
              Data stored in PostgreSQL · last synced{" "}
              {new Date(data.generatedAt).toLocaleTimeString()}
            </span>
          </footer>
        </div>
      </main>

      {modal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-[2px]"
          onClick={closeModal}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            className={`my-auto max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ${
              modal === "tenantDetail" ? "max-w-lg" : "max-w-md"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {modal !== "backup" && modal !== "tenantDetail" && (
              <div className="mb-4 flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold tracking-tight text-slate-900">
                  {modal === "plot" && "Add a plot"}
                  {modal === "unit" && "Add a unit"}
                  {modal === "tenant" && "Onboard a tenant"}
                  {modal === "payment" && "Record a payment"}
                  {modal === "request" && "New request or notice"}
                </h3>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={closeModal}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <Icon d="M6 6l12 12M18 6L6 18" />
                </button>
              </div>
            )}

            {modal === "plot" && (
              <PlotForm busy={busy} onSave={saveAndClose} onCancel={closeModal} />
            )}
            {modal === "unit" && (
              <UnitForm
                plots={plots}
                busy={busy}
                onSave={saveAndClose}
                onCancel={closeModal}
              />
            )}
            {modal === "tenant" && (
              <TenantForm
                plots={plots}
                units={units}
                busy={busy}
                onSave={saveAndClose}
                onCancel={closeModal}
              />
            )}
            {modal === "payment" && (
              <PaymentForm
                tenants={paymentTenants}
                presetTenantId={presetPaymentTenant}
                busy={busy}
                onSave={saveAndClose}
                onCancel={closeModal}
              />
            )}
            {modal === "request" && (
              <RequestForm
                plots={plots}
                busy={busy}
                onSave={saveAndClose}
                onCancel={closeModal}
              />
            )}
            {modal === "backup" && (
              <div>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-slate-900">
                      Restore from JSON backup
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Bring an exported workspace back into the database.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close dialog"
                    onClick={closeModal}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Icon d="M6 6l12 12M18 6L6 18" />
                  </button>
                </div>
                <RestoreBackupModal
                  busy={busy}
                  onSave={saveAndClose}
                  onCancel={closeModal}
                />
              </div>
            )}
            {modal === "tenantDetail" && detailTenant && (
              <div>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold tracking-tight text-slate-900">
                    Tenant account
                  </h3>
                  <button
                    type="button"
                    aria-label="Close dialog"
                    onClick={closeModal}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Icon d="M6 6l12 12M18 6L6 18" />
                  </button>
                </div>
                <TenantDetail
                  tenant={detailTenant}
                  payments={payments.filter((p) => p.tenantId === detailTenant.id)}
                  busy={busy}
                  onRecordPayment={() => {
                    setPresetPaymentTenant(detailTenant.id);
                    setModal("payment");
                  }}
                  onVacate={() => void saveAndClose("vacateTenant", { id: detailTenant.id })}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[60] flex max-w-xs items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg ${
            toast.kind === "ok"
              ? "bg-[#062c1e] text-emerald-50"
              : "bg-red-600 text-white"
          }`}
        >
          <Icon
            d={toast.kind === "ok" ? "M20 6L9 17l-5-5" : "M12 9v4m0 4h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"}
            className="mt-0.5 h-4 w-4"
          />
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-1 opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Overview ----------------------------- */

function OverviewView({
  kpis,
  payments,
  requests,
  overdue,
  openModal,
  go,
}: {
  kpis: WorkspaceData["kpis"];
  payments: Payment[];
  requests: RequestNotice[];
  overdue: Tenant[];
  openModal: (kind: ModalKind, tenantId?: number) => void;
  go: (view: View) => void;
}) {
  const collectionRate = kpis.expectedMonthly
    ? Math.round((kpis.collectedThisMonth / kpis.expectedMonthly) * 100)
    : 0;

  const actions: { label: string; sub: string; onClick: () => void }[] = [
    { label: "Add plot", sub: "New property", onClick: () => openModal("plot") },
    { label: "Add unit", sub: "Bedsitter / house / shop", onClick: () => openModal("unit") },
    { label: "Add tenant", sub: "Assign a vacant unit", onClick: () => openModal("tenant") },
    { label: "Record payment", sub: "M-Pesa / bank / cash", onClick: () => openModal("payment") },
    { label: "Notice or request", sub: "Tenant updates", onClick: () => openModal("request") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Portfolio overview
          </h2>
          <p className="text-sm text-slate-500">
            Occupancy, rent collection, notices and backups across every plot.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/api/backup" download className={btnSecondaryCls}>
            Download backup
          </a>
          <button type="button" onClick={() => openModal("backup")} className={btnPrimaryCls}>
            Restore JSON backup
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Occupancy"
          value={`${kpis.occupancy}%`}
          hint={`${kpis.occupiedUnits}/${kpis.totalUnits} units · ${kpis.vacantUnits} vacant`}
          tone="emerald"
          progress={kpis.occupancy}
        />
        <KpiCard
          label="Active tenants"
          value={String(kpis.activeTenants)}
          hint={`${kpis.plots} plot${kpis.plots === 1 ? "" : "s"} · ${kes(kpis.expectedMonthly)}/mo expected`}
        />
        <KpiCard
          label="Collected this month"
          value={kes(kpis.collectedThisMonth)}
          hint={`${collectionRate}% of expected · ${kes(kpis.collectedTotal)} all-time`}
          tone="emerald"
          progress={collectionRate}
        />
        <KpiCard
          label="Arrears"
          value={kes(kpis.arrears)}
          hint={`${kpis.tenantsInArrears} tenant${kpis.tenantsInArrears === 1 ? "" : "s"} owing`}
          tone={kpis.arrears > 0 ? "red" : "slate"}
        />
      </div>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Quick actions</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#062c1e] hover:shadow-sm"
            >
              <div className="text-sm font-semibold text-slate-900">
                + {action.label}
              </div>
              <div className="text-xs text-slate-500">{action.sub}</div>
            </button>
          ))}
        </div>
      </section>

      {kpis.totalUnits === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
          Start by adding a plot and its units, or{" "}
          <button
            type="button"
            className="font-semibold text-[#062c1e] underline"
            onClick={() => openModal("backup")}
          >
            restore an existing JSON backup
          </button>{" "}
          to bring your data in right away.{" "}
          <button
            type="button"
            className="font-semibold text-emerald-700 underline"
            onClick={() => go("properties")}
          >
            Go to plots &amp; units
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent payments</h3>
            <button type="button" onClick={() => go("payments")} className={btnGhostCls}>
              View ledger →
            </button>
          </div>
          {payments.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">No payments recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {payments.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900">
                      {p.tenantName}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {formatDate(p.paidOn)} · {String(p.method).toUpperCase()}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </div>
                  </div>
                  <div className="whitespace-nowrap font-semibold text-emerald-800">
                    {kes(p.amount)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Requests &amp; notices</h3>
            <button type="button" onClick={() => go("requests")} className={btnGhostCls}>
              Manage all →
            </button>
          </div>
          {requests.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">Nothing logged yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {requests.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900">{r.title}</div>
                    <div className="truncate text-xs text-slate-500">
                      {r.target} · {formatDate(r.date)}
                    </div>
                  </div>
                  <Badge
                    tone={
                      r.status === "resolved"
                        ? "emerald"
                        : r.status === "sent"
                          ? "blue"
                          : "amber"
                    }
                  >
                    {r.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {overdue.length > 0 && (
        <div className="rounded-xl border border-red-100 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Follow up on arrears
            </h3>
            <button type="button" onClick={() => go("tenants")} className={btnGhostCls}>
              Open tenants →
            </button>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {overdue
              .slice()
              .sort((a, b) => b.balance - a.balance)
              .slice(0, 4)
              .map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900">{t.name}</div>
                    <div className="truncate text-xs text-slate-500">
                      {t.plotName} · {t.unitNumber} · {t.phone || "no phone"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="whitespace-nowrap text-sm font-semibold text-red-600">
                      {kes(t.balance)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openModal("payment", t.id)}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Record
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Properties ---------------------------- */

function PropertiesView({
  plots,
  units,
  onAddPlot,
  onAddUnit,
}: {
  plots: WorkspaceData["plots"];
  units: Unit[];
  onAddPlot: () => void;
  onAddUnit: () => void;
}) {
  const [plotFilter, setPlotFilter] = useState("all");
  const visibleUnits =
    plotFilter === "all" ? units : units.filter((u) => String(u.plotId) === plotFilter);

  return (
    <div className="space-y-7">
      <div>
        <SectionHeading
          title="Plots"
          subtitle="Every property in the agency portfolio."
          action="+ Add plot"
          onAction={onAddPlot}
        />
        <DataTable
          head={["Plot", "Location", "Units", "Occupancy"]}
          isEmpty={plots.length === 0}
          empty="No plots yet. Add your first plot to start creating units."
        >
          {plots.map((plot) => {
            const plotUnits = units.filter((u) => u.plotId === plot.id);
            const occupied = plotUnits.filter((u) => u.occupant).length;
            const pct = plotUnits.length
              ? Math.round((occupied / plotUnits.length) * 100)
              : 0;
            return (
              <tr key={plot.id}>
                <td className="px-3 py-2.5 font-medium text-slate-900">{plot.name}</td>
                <td className="px-3 py-2.5 text-slate-500">{plot.location || "—"}</td>
                <td className="px-3 py-2.5">{plotUnits.length}</td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#062c1e]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500">
                      {occupied}/{plotUnits.length}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </DataTable>
      </div>

      <div>
        <SectionHeading
          title="Units"
          subtitle="Rent, occupancy and current tenant per unit."
          action={plots.length > 0 ? "+ Add unit" : undefined}
          onAction={onAddUnit}
        >
          {plots.length > 0 && (
            <select
              value={plotFilter}
              onChange={(e) => setPlotFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700"
              aria-label="Filter units by plot"
            >
              <option value="all">All plots</option>
              {plots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </SectionHeading>
        {plots.length === 0 && units.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            Add a plot first — units always belong to a plot.
          </div>
        ) : (
          <DataTable
            head={["Plot", "Unit", "Monthly rent", "Status"]}
            isEmpty={visibleUnits.length === 0}
            empty="No units here yet."
            footer={`${visibleUnits.length} unit${visibleUnits.length === 1 ? "" : "s"} · ${visibleUnits.filter((u) => u.occupant).length} occupied · ${kes(visibleUnits.reduce((sum, u) => sum + u.rent, 0))} potential monthly rent`}
          >
            {visibleUnits.map((u) => (
              <tr key={u.id}>
                <td className="px-3 py-2.5 text-slate-600">{u.plotName}</td>
                <td className="px-3 py-2.5 font-medium text-slate-900">{u.unitNumber}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{kes(u.rent)}</td>
                <td className="px-3 py-2.5">
                  {u.occupant ? (
                    <Badge tone="emerald">{u.occupant}</Badge>
                  ) : (
                    <Badge tone="slate">Vacant</Badge>
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- Tenants ----------------------------- */

function TenantsView({
  tenants,
  onAddTenant,
  onOpenTenant,
  onRecordPayment,
}: {
  tenants: Tenant[];
  onAddTenant: () => void;
  onOpenTenant: (id: number) => void;
  onRecordPayment: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.plotName.toLowerCase().includes(q) ||
        t.unitNumber.toLowerCase().includes(q);
      const matchesFilter =
        filter === "all"
          ? true
          : filter === "active"
            ? t.status === "active"
            : filter === "arrears"
              ? t.status === "active" && t.balance > 0
              : t.status === "vacated";
      return matchesQuery && matchesFilter;
    });
  }, [tenants, query, filter]);

  const arrears = rows.reduce(
    (sum, t) => sum + (t.status === "active" ? t.balance : 0),
    0,
  );

  return (
    <div>
      <SectionHeading
        title="Tenants"
        subtitle="Open a tenant to see their ledger, record payments or vacate a unit."
        action="+ Add tenant"
        onAction={onAddTenant}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, unit or plot…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          aria-label="Filter tenants"
        >
          <option value="all">All tenants</option>
          <option value="active">Active</option>
          <option value="arrears">In arrears</option>
          <option value="vacated">Vacated</option>
        </select>
      </div>

      <DataTable
        head={["Tenant", "Phone", "Unit", "Rent", "Balance", "Status", ""]}
        isEmpty={rows.length === 0}
        empty={
          tenants.length === 0
            ? "No tenants yet. Onboard your first tenant to start tracking rent."
            : "No tenants match those filters."
        }
        footer={`${rows.length} of ${tenants.length} tenant${tenants.length === 1 ? "" : "s"} · ${kes(arrears)} outstanding in this view`}
      >
        {rows.map((t) => (
          <tr
            key={t.id}
            className={t.status === "vacated" ? "text-slate-400" : "hover:bg-slate-50/70"}
          >
            <td className="px-3 py-2.5">
              <button
                type="button"
                onClick={() => onOpenTenant(t.id)}
                className="font-medium text-slate-900 underline-offset-2 hover:underline"
              >
                {t.name}
              </button>
              <div className="text-[11px] text-slate-400">ID {t.idNumber || "—"}</div>
            </td>
            <td className="whitespace-nowrap px-3 py-2.5">{t.phone || "—"}</td>
            <td className="whitespace-nowrap px-3 py-2.5">
              {t.plotName} · {t.unitNumber}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5">{kes(t.rent)}</td>
            <td
              className={`whitespace-nowrap px-3 py-2.5 font-medium ${
                t.status === "active" && t.balance > 0 ? "text-red-600" : "text-emerald-800"
              }`}
            >
              {t.status === "active" ? (t.balance > 0 ? kes(t.balance) : "Cleared") : "—"}
            </td>
            <td className="px-3 py-2.5">
              <Badge tone={t.status === "active" ? "emerald" : "slate"}>{t.status}</Badge>
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right">
              {t.status === "active" && (
                <button
                  type="button"
                  onClick={() => onRecordPayment(t.id)}
                  className={btnGhostCls}
                >
                  Record payment
                </button>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

/* ------------------------------ Payments ----------------------------- */

function PaymentsView({
  payments,
  kpis,
  onRecordPayment,
}: {
  payments: Payment[];
  kpis: WorkspaceData["kpis"];
  onRecordPayment: () => void;
}) {
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("all");
  const thisMonth = currentMonthKey();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesQuery =
        !q ||
        p.tenantName.toLowerCase().includes(q) ||
        (p.reference ?? "").toLowerCase().includes(q) ||
        (p.note ?? "").toLowerCase().includes(q);
      const matchesMethod = method === "all" || p.method === method;
      return matchesQuery && matchesMethod;
    });
  }, [payments, query, method]);

  const total = rows.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div>
      <SectionHeading
        title="Payments ledger"
        subtitle="Every shilling received, with method and reference for reconciliation."
        action="+ Record payment"
        onAction={onRecordPayment}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="All-time collected"
          value={kes(kpis.collectedTotal)}
          hint={`${payments.length} payment${payments.length === 1 ? "" : "s"} recorded`}
          tone="emerald"
        />
        <KpiCard
          label="This month"
          value={kes(kpis.collectedThisMonth)}
          hint={`Expected ${kes(kpis.expectedMonthly)}`}
          tone="emerald"
          progress={
            kpis.expectedMonthly
              ? Math.round((kpis.collectedThisMonth / kpis.expectedMonthly) * 100)
              : 0
          }
        />
        <KpiCard
          label="Outstanding"
          value={kes(kpis.arrears)}
          hint={`${kpis.tenantsInArrears} tenant${kpis.tenantsInArrears === 1 ? "" : "s"} in arrears`}
          tone={kpis.arrears > 0 ? "red" : "slate"}
        />
        <KpiCard
          label="In this view"
          value={kes(total)}
          hint={`${rows.length} row${rows.length === 1 ? "" : "s"}`}
        />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tenant, reference or note…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          aria-label="Filter by payment method"
        >
          <option value="all">All methods</option>
          <option value="mpesa">M-Pesa</option>
          <option value="bank">Bank</option>
          <option value="cash">Cash</option>
        </select>
      </div>

      <DataTable
        head={["Date", "Tenant", "Amount", "Method", "Reference", "Note"]}
        isEmpty={rows.length === 0}
        empty={
          payments.length === 0
            ? "No payments recorded yet."
            : "No payments match those filters."
        }
        footer={`Total in view: ${kes(total)}`}
      >
        {rows.map((p) => (
          <tr key={p.id}>
            <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
              {formatDate(p.paidOn)}
              {monthKey(p.paidOn) === thisMonth && (
                <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                  New
                </span>
              )}
            </td>
            <td className="px-3 py-2.5 font-medium text-slate-900">{p.tenantName}</td>
            <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-emerald-800">
              {kes(p.amount)}
            </td>
            <td className="px-3 py-2.5">
              <Badge
                tone={p.method === "mpesa" ? "emerald" : p.method === "bank" ? "blue" : "slate"}
              >
                {p.method}
              </Badge>
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-600">
              {p.reference || "—"}
            </td>
            <td className="px-3 py-2.5 text-xs text-slate-500">{p.note || "—"}</td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

/* ------------------------------ Requests ----------------------------- */

function RequestsView({
  requests,
  onAddRequest,
  onToggle,
  busy,
}: {
  requests: RequestNotice[];
  onAddRequest: () => void;
  onToggle: (id: number) => void;
  busy: boolean;
}) {
  const [tab, setTab] = useState("all");

  const tabs = [
    { id: "all", label: "All" },
    { id: "open", label: "Open" },
    { id: "resolved", label: "Resolved" },
    { id: "requests", label: "Requests" },
    { id: "notices", label: "Notices" },
  ];

  const rows = requests.filter((r) => {
    if (tab === "all") return true;
    if (tab === "requests") return r.type === "request";
    if (tab === "notices") return r.type === "notice";
    return r.status === tab;
  });

  return (
    <div>
      <SectionHeading
        title="Requests & notices"
        subtitle="Maintenance requests raised by tenants and notices sent to them."
        action="+ New item"
        onAction={onAddRequest}
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const count =
            t.id === "all"
              ? requests.length
              : t.id === "requests" || t.id === "notices"
                ? requests.filter((r) => r.type === (t.id === "requests" ? "request" : "notice"))
                    .length
                : requests.filter((r) => r.status === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-[#062c1e] text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {t.label} <span className="opacity-60">{count}</span>
            </button>
          );
        })}
      </div>

      <DataTable
        head={["Type", "Title", "Target", "Date", "Status", ""]}
        isEmpty={rows.length === 0}
        empty={
          requests.length === 0
            ? "Nothing logged yet. Send a notice or record a tenant request."
            : "No items in this view."
        }
      >
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="px-3 py-2.5">
              <Badge tone={r.type === "notice" ? "blue" : "amber"}>{r.type}</Badge>
            </td>
            <td className="px-3 py-2.5">
              <div className="font-medium text-slate-900">{r.title}</div>
              {r.details && (
                <div className="max-w-md text-xs leading-relaxed text-slate-500">
                  {r.details}
                </div>
              )}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{r.target}</td>
            <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
              {formatDate(r.date)}
            </td>
            <td className="px-3 py-2.5">
              <Badge
                tone={r.status === "resolved" ? "emerald" : r.status === "sent" ? "blue" : "amber"}
              >
                {r.status}
              </Badge>
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right">
              <button
                type="button"
                onClick={() => onToggle(r.id)}
                disabled={busy}
                className={btnGhostCls}
              >
                {r.status === "resolved" ? "Reopen" : "Mark resolved"}
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

/* ------------------------------ Settings ----------------------------- */

function SettingsView({
  settings,
  kpis,
  busy,
  onSave,
  onRestore,
}: {
  settings: AgencySettings;
  kpis: WorkspaceData["kpis"];
  busy: boolean;
  onSave: (values: AgencySettings) => Promise<SaveResult>;
  onRestore: () => void;
}) {
  // Local edits are kept as a draft so saved settings always win on refresh.
  const [draft, setDraft] = useState<Partial<AgencySettings>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const form: AgencySettings = { ...settings, ...draft };

  const fields: { key: keyof AgencySettings; label: string; hint?: string }[] = [
    { key: "agencyName", label: "Agency name" },
    { key: "agencyCode", label: "Agency code", hint: "Shown as a badge in the header." },
    { key: "tagline", label: "Workspace tagline" },
    { key: "tillNumber", label: "M-Pesa till number" },
    { key: "tillName", label: "Till registered name" },
    { key: "paybill", label: "Paybill number" },
    { key: "billingPhone", label: "Billing phone" },
    { key: "poweredBy", label: "Footer credit" },
  ];

  async function submit() {
    setError("");
    setSaved(false);
    const result = await onSave(form);
    if (!result.ok) {
      setError(result.error ?? "Could not save settings.");
      return;
    }
    setDraft({});
    setSaved(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Branding &amp; settings
        </h2>
        <p className="text-sm text-slate-500">
          Agency details, payment channels used in tenant reminders, and backup controls.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">Backup &amp; restore</h3>
        <p className="mt-1 text-xs text-slate-500">
          {kpis.plots} plots · {kpis.totalUnits} units · {kpis.activeTenants} active tenants ·{" "}
          {kpis.collectedTotal ? kes(kpis.collectedTotal) : "KES 0"} collected all-time
        </p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <a href="/api/backup" download className={btnSecondaryCls}>
            Export JSON backup
          </a>
          <button type="button" onClick={onRestore} className={btnPrimaryCls}>
            Restore JSON backup
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
          Backups are generated from the live PostgreSQL workspace, so they always match
          what tenants and the office see.
        </p>
      </div>

      <form
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <h3 className="text-sm font-semibold text-slate-900">Agency &amp; payment details</h3>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block text-xs font-medium text-slate-600">
              {field.label}
              <input
                value={form[field.key]}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                className={`${inputCls} mt-1`}
              />
              {field.hint && (
                <span className="mt-1 block text-[11px] text-slate-400">{field.hint}</span>
              )}
            </label>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600">
          <span className="font-semibold text-slate-800">Tenant payment channels:</span>{" "}
          {form.tillNumber ? (
            <>
              M-Pesa till <b>{form.tillNumber}</b>
              {form.tillName ? ` (${form.tillName})` : ""}
            </>
          ) : (
            "M-Pesa till not set"
          )}
          {form.paybill ? (
            <>
              {" "}
              · Paybill <b>{form.paybill}</b>
            </>
          ) : (
            " · Paybill not set"
          )}
          {form.billingPhone ? (
            <>
              {" "}
              · Billing line <b>{form.billingPhone}</b>
            </>
          ) : null}
          . These appear on the tenant portal.
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}
        {saved && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            Settings saved to the database.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft({});
              setSaved(false);
              setError("");
            }}
            className={btnSecondaryCls}
          >
            Reset
          </button>
          <button type="submit" disabled={busy} className={btnPrimaryCls}>
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>

      <p className="text-xs text-slate-400">
        Today is {todayISO()}. Rent balances accrue from each tenant&apos;s move-in month
        and reduce automatically as payments are recorded.
      </p>
    </div>
  );
}
