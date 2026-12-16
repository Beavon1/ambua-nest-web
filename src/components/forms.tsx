"use client";

import React, { useMemo, useState } from "react";
import { formatDate, initials, kes, todayISO } from "@/lib/format";
import type { Payment, Plot, Tenant, Unit } from "@/lib/types";
import {
  Badge,
  Field,
  FormShell,
  Icon,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from "@/components/ui";

export type SaveResult = { ok: boolean; error?: string };
export type SaveFn = (
  action: string,
  payload: Record<string, unknown>,
) => Promise<SaveResult>;

type FormProps = { busy: boolean; onSave: SaveFn; onCancel: () => void };

/* ------------------------------- Plot ------------------------------- */

export function PlotForm({ busy, onSave, onCancel }: FormProps) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (!name.trim()) return setError("Give the plot a recognisable name.");
    const res = await onSave("addPlot", { name, location });
    if (!res.ok) setError(res.error ?? "Could not add the plot.");
  }

  return (
    <FormShell
      error={error}
      busy={busy}
      submitLabel="Add plot"
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field label="Plot / property name">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Elgon View Apartments"
          className={inputCls}
        />
      </Field>
      <Field label="Location" hint="Area, town or street address.">
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Kapsoya, Eldoret"
          className={inputCls}
        />
      </Field>
    </FormShell>
  );
}

/* ------------------------------- Unit ------------------------------- */

export function UnitForm({
  plots,
  busy,
  onSave,
  onCancel,
}: FormProps & { plots: Plot[] }) {
  const [plotId, setPlotId] = useState(String(plots[0]?.id ?? ""));
  const [unitNumber, setUnitNumber] = useState("");
  const [rent, setRent] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (!plotId) return setError("Add a plot first, then create units under it.");
    if (!unitNumber.trim()) return setError("Enter the unit number or house name.");
    const res = await onSave("addUnit", { plotId, unitNumber, rent: Number(rent) || 0 });
    if (!res.ok) setError(res.error ?? "Could not add the unit.");
  }

  return (
    <FormShell
      error={error}
      busy={busy}
      submitLabel="Add unit"
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field label="Plot">
        <select
          value={plotId}
          onChange={(e) => setPlotId(e.target.value)}
          className={selectCls}
        >
          {plots.length === 0 && <option value="">No plots yet</option>}
          {plots.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Unit number">
          <input
            autoFocus
            value={unitNumber}
            onChange={(e) => setUnitNumber(e.target.value)}
            placeholder="A5 / Shop 2"
            className={inputCls}
          />
        </Field>
        <Field label="Monthly rent (KES)">
          <input
            type="number"
            min={0}
            step={500}
            value={rent}
            onChange={(e) => setRent(e.target.value)}
            placeholder="12000"
            className={inputCls}
          />
        </Field>
      </div>
    </FormShell>
  );
}

/* ------------------------------ Tenant ------------------------------ */

export function TenantForm({
  plots,
  units,
  busy,
  onSave,
  onCancel,
}: FormProps & { plots: Plot[]; units: Unit[] }) {
  const vacant = useMemo(() => units.filter((u) => !u.occupant), [units]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [unitId, setUnitId] = useState(String(vacant[0]?.id ?? ""));
  const [rent, setRent] = useState(String(vacant[0]?.rent ?? ""));
  const [moveInDate, setMoveInDate] = useState(todayISO());
  const [error, setError] = useState("");

  function pickUnit(value: string) {
    setUnitId(value);
    const unit = vacant.find((u) => String(u.id) === value);
    if (unit) setRent(String(unit.rent));
  }

  async function submit() {
    setError("");
    if (!name.trim()) return setError("Enter the tenant's full name.");
    if (!phone.trim()) return setError("A phone number is needed for rent reminders.");
    if (!unitId) return setError("Select a vacant unit to assign.");
    const res = await onSave("addTenant", {
      name,
      phone,
      idNumber,
      unitId,
      rent: Number(rent) || 0,
      moveInDate,
    });
    if (!res.ok) setError(res.error ?? "Could not onboard the tenant.");
  }

  return (
    <FormShell
      error={error}
      busy={busy}
      submitLabel="Onboard tenant"
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field label="Full name">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Grace Wanjiku"
          className={inputCls}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Phone">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+2547…"
            className={inputCls}
          />
        </Field>
        <Field label="National ID">
          <input
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            placeholder="12345678"
            className={inputCls}
          />
        </Field>
      </div>
      <Field
        label="Assign unit"
        hint={
          vacant.length === 0
            ? "No vacant units available — add a unit or vacate an existing tenant first."
            : `${vacant.length} vacant unit${vacant.length === 1 ? "" : "s"} across ${plots.length} plot${plots.length === 1 ? "" : "s"}.`
        }
      >
        <select
          value={unitId}
          onChange={(e) => pickUnit(e.target.value)}
          className={selectCls}
          disabled={vacant.length === 0}
        >
          {vacant.length === 0 && <option value="">No vacant units</option>}
          {vacant.map((u) => (
            <option key={u.id} value={u.id}>
              {u.plotName} · {u.unitNumber} — {kes(u.rent)}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Agreed rent (KES)">
          <input
            type="number"
            min={0}
            step={500}
            value={rent}
            onChange={(e) => setRent(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Move-in date">
          <input
            type="date"
            value={moveInDate}
            onChange={(e) => setMoveInDate(e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
        Rent is charged from the move-in month. The balance is tracked automatically as
        months accrue minus payments received.
      </p>
    </FormShell>
  );
}

/* ------------------------------ Payment ----------------------------- */

export function PaymentForm({
  tenants,
  presetTenantId,
  busy,
  onSave,
  onCancel,
}: FormProps & { tenants: Tenant[]; presetTenantId?: number | null }) {
  const initialId = presetTenantId ?? tenants[0]?.id ?? null;
  const initialTenant = tenants.find((t) => t.id === initialId);
  const [tenantId, setTenantId] = useState(String(initialId ?? ""));
  const [amount, setAmount] = useState(
    String(initialTenant?.balance || initialTenant?.rent || ""),
  );
  const [method, setMethod] = useState("mpesa");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const selected = tenants.find((t) => String(t.id) === tenantId);

  function pickTenant(value: string) {
    setTenantId(value);
    const t = tenants.find((u) => String(u.id) === value);
    if (t) setAmount(String(t.balance > 0 ? t.balance : t.rent));
  }

  async function submit() {
    setError("");
    if (!tenantId) return setError("Select the tenant making this payment.");
    if (!(Number(amount) > 0)) return setError("Enter an amount greater than zero.");
    const res = await onSave("recordPayment", {
      tenantId,
      amount: Number(amount),
      method,
      reference,
      paidOn,
      note,
    });
    if (!res.ok) setError(res.error ?? "Could not record the payment.");
  }

  return (
    <FormShell
      error={error}
      busy={busy}
      submitLabel="Record payment"
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field
        label="Tenant"
        hint={
          selected
            ? `${selected.plotName} · ${selected.unitNumber} — outstanding ${kes(selected.balance)}`
            : undefined
        }
      >
        <select
          value={tenantId}
          onChange={(e) => pickTenant(e.target.value)}
          className={selectCls}
        >
          {tenants.length === 0 && <option value="">No tenants yet</option>}
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} · {t.unitNumber} {t.status !== "active" ? "(vacated)" : ""}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (KES)">
          <input
            type="number"
            min={1}
            step={100}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Payment date">
          <input
            type="date"
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Method">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className={selectCls}
          >
            <option value="mpesa">M-Pesa</option>
            <option value="bank">Bank transfer</option>
            <option value="cash">Cash</option>
          </select>
        </Field>
        <Field label="Reference" hint="M-Pesa code, bank slip or receipt no.">
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="QK7H2LM9P"
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Part payment for October"
          className={inputCls}
        />
      </Field>
    </FormShell>
  );
}

/* ------------------------------ Request ----------------------------- */

export function RequestForm({
  plots,
  busy,
  onSave,
  onCancel,
}: FormProps & { plots: Plot[] }) {
  const [type, setType] = useState<"request" | "notice">("request");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("All units");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (!title.trim()) return setError("Add a short title.");
    const res = await onSave("addRequest", { type, title, target, details });
    if (!res.ok) setError(res.error ?? "Could not save the item.");
  }

  return (
    <FormShell
      error={error}
      busy={busy}
      submitLabel={type === "notice" ? "Send notice" : "Log request"}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        {(["request", "notice"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setType(option)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize transition ${
              type === option
                ? "bg-white text-[#062c1e] shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {option === "request" ? "Tenant request" : "Notice to tenants"}
          </button>
        ))}
      </div>
      <Field label="Title">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            type === "notice" ? "e.g. Water rationing on Saturday" : "e.g. Leaking kitchen tap"
          }
          className={inputCls}
        />
      </Field>
      <Field label="Target" hint="A plot, a specific unit, or everyone.">
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          list="request-targets"
          className={inputCls}
        />
        <datalist id="request-targets">
          <option value="All units" />
          {plots.map((p) => (
            <option key={p.id} value={p.name} />
          ))}
        </datalist>
      </Field>
      <Field label="Details">
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          placeholder="Share the specifics so the caretaker can act quickly."
          className={inputCls}
        />
      </Field>
    </FormShell>
  );
}

/* --------------------------- Restore backup -------------------------- */

const BACKUP_LISTS = ["plots", "units", "tenants", "payments", "requests"] as const;

export function RestoreBackupModal({ busy, onSave, onCancel }: FormProps) {
  const [preview, setPreview] = useState<Record<string, number> | null>(null);
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  async function handleFile(file: File | null | undefined) {
    setError("");
    setPreview(null);
    setPayload(null);
    setFileName("");
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("That file is not a JSON backup object.");
      }
      const counts: Record<string, number> = {};
      for (const key of BACKUP_LISTS) {
        counts[key] = Array.isArray(parsed[key])
          ? (parsed[key] as unknown[]).length
          : 0;
      }
      if (Object.values(counts).every((n) => n === 0)) {
        throw new Error(
          "No plots, units, tenants, payments or requests were found in that file.",
        );
      }
      setPreview(counts);
      setPayload(parsed);
      setFileName(file.name);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not read that backup file.",
      );
    }
  }

  async function restore() {
    setError("");
    if (!payload) return setError("Choose a backup file first.");
    const res = await onSave("restoreBackup", { payload });
    if (!res.ok) setError(res.error ?? "Restore failed.");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600">
        Restoring <b>replaces everything</b> currently in the workspace — plots, units,
        tenants, payments, requests and settings. Download a fresh backup first if you
        are unsure.
      </div>

      <Field label="Backup file (.json)">
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#062c1e] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
        />
      </Field>

      {preview && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
            <Icon d="M20 6L9 17l-5-5" className="h-4 w-4" />
            {fileName || "Backup ready"}
          </div>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-xs text-emerald-900/80">
            {BACKUP_LISTS.map((key) => (
              <div key={key} className="rounded-lg bg-white/70 px-2 py-1.5">
                <dt className="capitalize text-emerald-700/70">{key}</dt>
                <dd className="text-sm font-semibold">{preview[key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <a href="/api/backup" download className={btnSecondaryCls}>
          Download current backup
        </a>
        <button type="button" onClick={onCancel} className={btnSecondaryCls}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void restore()}
          disabled={busy || !payload}
          className={btnPrimaryCls}
        >
          {busy ? "Restoring…" : "Restore backup"}
        </button>
      </div>
    </div>
  );
}

/* --------------------------- Tenant details -------------------------- */

export function TenantDetail({
  tenant,
  payments,
  busy,
  onRecordPayment,
  onVacate,
}: {
  tenant: Tenant;
  payments: Payment[];
  busy: boolean;
  onRecordPayment: () => void;
  onVacate: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-[#062c1e] text-sm font-semibold text-white">
          {initials(tenant.name)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900">
            {tenant.name}
          </div>
          <div className="truncate text-xs text-slate-500">
            {tenant.phone || "No phone"} · ID {tenant.idNumber || "—"}
          </div>
        </div>
        <div className="ml-auto">
          <Badge tone={tenant.status === "active" ? "emerald" : "slate"}>
            {tenant.status}
          </Badge>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        {[
          ["Unit", `${tenant.plotName} · ${tenant.unitNumber}`],
          ["Monthly rent", kes(tenant.rent)],
          ["Move-in", formatDate(tenant.moveInDate)],
          ["Total paid", kes(paid)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
            <dt className="text-[11px] uppercase tracking-wide text-slate-400">{label}</dt>
            <dd className="truncate font-medium text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>

      {tenant.status === "active" && (
        <div
          className={`rounded-xl px-3.5 py-3 text-sm font-semibold ${
            tenant.balance > 0
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {tenant.balance > 0
            ? `Outstanding balance: ${kes(tenant.balance)}`
            : "Rent account is fully cleared."}
        </div>
      )}

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Payment history
        </h4>
        {payments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500">
            No payments recorded for this tenant yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {payments.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-800">
                    {formatDate(p.paidOn)}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {String(p.method).toUpperCase()}
                    {p.reference ? ` · ${p.reference}` : ""}
                    {p.note ? ` · ${p.note}` : ""}
                  </div>
                </div>
                <div className="text-sm font-semibold text-emerald-800">
                  {kes(p.amount)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {tenant.status === "active" && (
        <div className="space-y-2 rounded-xl border border-slate-200 p-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onRecordPayment} className={btnPrimaryCls}>
              Record payment
            </button>
            {!confirming && (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className={btnSecondaryCls}
              >
                Vacate tenant
              </button>
            )}
          </div>
          {confirming && (
            <div className="rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <p className="font-medium">
                Vacate {tenant.name} and release {tenant.unitNumber}?
              </p>
              <p className="mt-1 text-red-700/80">
                The tenant keeps their payment history but the unit becomes available for
                a new tenant.
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onVacate}
                  className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {busy ? "Working…" : "Confirm vacate"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Keep tenant
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
