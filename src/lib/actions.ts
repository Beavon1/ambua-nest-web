import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  payments,
  plots,
  requests,
  settings,
  tenants,
  units,
} from "@/db/schema";
import { todayISO } from "@/lib/format";
import { getWorkspaceData } from "@/lib/workspace";
import {
  DEFAULT_SETTINGS,
  type AgencySettings,
  type WorkspaceData,
} from "@/lib/types";

export class ValidationError extends Error {}

function fail(message: string): never {
  throw new ValidationError(message);
}

const str = (v: unknown, fallback = "") =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : fallback;

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

function cleanSettings(input: unknown): AgencySettings {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    agencyName: str(o.agencyName, DEFAULT_SETTINGS.agencyName) || DEFAULT_SETTINGS.agencyName,
    agencyCode: str(o.agencyCode, DEFAULT_SETTINGS.agencyCode),
    tagline: str(o.tagline, DEFAULT_SETTINGS.tagline),
    tillNumber: str(o.tillNumber),
    tillName: str(o.tillName),
    paybill: str(o.paybill),
    billingPhone: str(o.billingPhone),
    poweredBy: str(o.poweredBy, DEFAULT_SETTINGS.poweredBy),
  };
}

/* ------------------------------- plots ------------------------------- */

export async function addPlot(input: Record<string, unknown>) {
  const name = str(input.name);
  if (!name) fail("Plot name is required.");
  if (name.length > 80) fail("Plot name is too long.");
  await db.insert(plots).values({ name, location: str(input.location) });
  return getWorkspaceData();
}

/* ------------------------------- units ------------------------------- */

export async function addUnit(input: Record<string, unknown>) {
  const plotId = num(input.plotId);
  const unitNumber = str(input.unitNumber);
  const rent = num(input.rent);
  if (!plotId) fail("Select the plot this unit belongs to.");
  if (!unitNumber) fail("Unit number is required.");
  if (rent < 0) fail("Rent cannot be negative.");
  const [plot] = await db.select().from(plots).where(eq(plots.id, plotId));
  if (!plot) fail("That plot no longer exists.");
  const existing = await db.select().from(units).where(eq(units.plotId, plotId));
  if (
    existing.some(
      (u) => u.unitNumber.toLowerCase() === unitNumber.toLowerCase(),
    )
  ) {
    fail(`Unit ${unitNumber} already exists in ${plot.name}.`);
  }
  await db.insert(units).values({ plotId, unitNumber, rent });
  return getWorkspaceData();
}

/* ------------------------------ tenants ------------------------------ */

export async function addTenant(input: Record<string, unknown>) {
  const name = str(input.name);
  const phone = str(input.phone);
  const idNumber = str(input.idNumber);
  const unitId = num(input.unitId);
  const moveInDate = str(input.moveInDate) || todayISO();
  if (!name) fail("Tenant name is required.");
  if (!phone) fail("Phone number is required for rent reminders.");
  if (!isDate(moveInDate)) fail("Move-in date is invalid.");
  const [unit] = await db.select().from(units).where(eq(units.id, unitId));
  if (!unit) fail("Select a vacant unit to assign.");

  const active = await db
    .select()
    .from(tenants)
    .where(eq(tenants.status, "active"));
  if (active.some((t) => t.unitId === unit.id)) {
    fail("That unit is already occupied. Vacate the current tenant first.");
  }
  if (active.some((t) => t.phone && t.phone.replace(/\D/g, "").slice(-9) === phone.replace(/\D/g, "").slice(-9))) {
    fail("An active tenant already uses that phone number.");
  }

  const rent = num(input.rent) || unit.rent;
  if (rent < 0) fail("Rent cannot be negative.");

  await db.insert(tenants).values({
    name,
    phone,
    idNumber,
    unitId: unit.id,
    rent,
    moveInDate,
    status: "active",
  });
  return getWorkspaceData();
}

export async function vacateTenant(input: Record<string, unknown>) {
  const id = num(input.id);
  if (!id) fail("Tenant reference is missing.");
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
  if (!tenant) fail("Tenant not found.");
  if (tenant.status === "vacated") return getWorkspaceData();
  await db
    .update(tenants)
    .set({ status: "vacated", unitId: null })
    .where(eq(tenants.id, id));
  return getWorkspaceData();
}

/* ------------------------------ payments ----------------------------- */

export async function recordPayment(input: Record<string, unknown>) {
  const tenantId = num(input.tenantId);
  const amount = num(input.amount);
  const method = str(input.method, "mpesa").toLowerCase();
  const reference = str(input.reference);
  const note = str(input.note);
  const paidOn = str(input.paidOn) || todayISO();
  if (!tenantId) fail("Select the tenant making the payment.");
  if (amount <= 0) fail("Enter a payment amount greater than zero.");
  if (!["mpesa", "bank", "cash"].includes(method)) fail("Unsupported payment method.");
  if (!isDate(paidOn)) fail("Payment date is invalid.");
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
  if (!tenant) fail("Tenant not found.");

  await db.insert(payments).values({
    tenantId: tenant.id,
    tenantName: tenant.name,
    amount,
    method,
    reference: reference || null,
    paidOn,
    note: note || null,
  });
  return getWorkspaceData();
}

/* ------------------------------ requests ----------------------------- */

export async function addRequest(input: Record<string, unknown>) {
  const type = str(input.type, "request") === "notice" ? "notice" : "request";
  const title = str(input.title);
  const details = str(input.details);
  const target = str(input.target) || "All units";
  if (!title) fail("Add a short title.");
  await db.insert(requests).values({
    type,
    title,
    target,
    status: type === "notice" ? "sent" : "open",
    date: todayISO(),
    details,
  });
  return getWorkspaceData();
}

export async function toggleRequest(input: Record<string, unknown>) {
  const id = num(input.id);
  if (!id) fail("Request reference is missing.");
  const [row] = await db.select().from(requests).where(eq(requests.id, id));
  if (!row) fail("Request not found.");
  const nextStatus =
    row.status === "resolved" ? (row.type === "notice" ? "sent" : "open") : "resolved";
  await db.update(requests).set({ status: nextStatus }).where(eq(requests.id, id));
  return getWorkspaceData();
}

/* ------------------------------ settings ----------------------------- */

export async function saveSettings(input: Record<string, unknown>) {
  const next = cleanSettings(input);
  await db
    .insert(settings)
    .values({ id: 1, ...next, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.id,
      set: { ...next, updatedAt: new Date() },
    });
  return getWorkspaceData();
}

/* --------------------------- restore backup -------------------------- */

export async function restoreBackup(input: Record<string, unknown>) {
  const payload = (input.payload ?? input) as Record<string, unknown>;
  const p = (payload.settings ?? {}) as Record<string, unknown>;
  const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const inPlots = list<Record<string, unknown>>(payload.plots);
  const inUnits = list<Record<string, unknown>>(payload.units);
  const inTenants = list<Record<string, unknown>>(payload.tenants);
  const inPayments = list<Record<string, unknown>>(payload.payments);
  const inRequests = list<Record<string, unknown>>(payload.requests);

  if (
    inPlots.length === 0 &&
    inUnits.length === 0 &&
    inTenants.length === 0 &&
    inPayments.length === 0 &&
    inRequests.length === 0
  ) {
    fail("That backup file contains no plots, units, tenants or payments.");
  }

  const nextSettings = cleanSettings(p);

  await db.transaction(async (tx) => {
    await tx.delete(payments);
    await tx.delete(requests);
    await tx.delete(tenants);
    await tx.delete(units);
    await tx.delete(plots);

    const plotIdMap = new Map<string, number>();
    const plotNameMap = new Map<string, number>();

    for (const raw of inPlots) {
      const name = str(raw.name) || "Imported plot";
      const [row] = await tx
        .insert(plots)
        .values({ name, location: str(raw.location) })
        .returning({ id: plots.id });
      if (raw.id != null) plotIdMap.set(String(raw.id), row.id);
      plotNameMap.set(name.toLowerCase(), row.id);
    }

    async function resolvePlotId(raw: Record<string, unknown>) {
      const byId = raw.plotId != null ? plotIdMap.get(String(raw.plotId)) : undefined;
      if (byId) return byId;
      const byName = raw.plotName
        ? plotNameMap.get(str(raw.plotName).toLowerCase())
        : undefined;
      if (byName) return byName;
      const fallbackName = str(raw.plotName) || "Imported plot";
      const [created] = await tx
        .insert(plots)
        .values({ name: fallbackName, location: "" })
        .returning({ id: plots.id });
      plotNameMap.set(fallbackName.toLowerCase(), created.id);
      return created.id;
    }

    const unitIdMap = new Map<string, number>();
    const unitKeyMap = new Map<string, number>();

    for (const raw of inUnits) {
      const plotId = await resolvePlotId(raw);
      const unitNumber = str(raw.unitNumber) || "Unit";
      const [row] = await tx
        .insert(units)
        .values({ plotId, unitNumber, rent: Math.max(0, num(raw.rent)) })
        .returning({ id: units.id });
      if (raw.id != null) unitIdMap.set(String(raw.id), row.id);
      const plotName =
        [...plotNameMap.entries()].find(([, id]) => id === plotId)?.[0] ?? "";
      unitKeyMap.set(`${plotName}|${unitNumber.toLowerCase()}`, row.id);
    }

    const tenantIdMap = new Map<string, number>();
    const tenantNameMap = new Map<string, number>();

    for (const raw of inTenants) {
      const name = str(raw.name) || "Tenant";
      let unitId: number | null = null;
      if (raw.unitId != null && unitIdMap.has(String(raw.unitId))) {
        unitId = unitIdMap.get(String(raw.unitId))!;
      } else if (raw.plotName || raw.unitNumber) {
        const key = `${str(raw.plotName).toLowerCase()}|${str(raw.unitNumber).toLowerCase()}`;
        unitId = unitKeyMap.get(key) ?? null;
      }
      const status = str(raw.status) === "vacated" ? "vacated" : "active";
      const moveIn = isDate(str(raw.moveInDate)) ? str(raw.moveInDate) : todayISO();
      const [row] = await tx
        .insert(tenants)
        .values({
          name,
          phone: str(raw.phone),
          idNumber: str(raw.idNumber),
          unitId: status === "active" ? unitId : null,
          rent: Math.max(0, num(raw.rent)),
          moveInDate: moveIn,
          status,
        })
        .returning({ id: tenants.id });
      if (raw.id != null) tenantIdMap.set(String(raw.id), row.id);
      tenantNameMap.set(name.toLowerCase(), row.id);
    }

    for (const raw of inPayments) {
      const mapped =
        (raw.tenantId != null ? tenantIdMap.get(String(raw.tenantId)) : undefined) ??
        tenantNameMap.get(str(raw.tenantName).toLowerCase());
      if (!mapped) continue;
      const method = str(raw.method, "mpesa").toLowerCase();
      await tx.insert(payments).values({
        tenantId: mapped,
        tenantName: str(raw.tenantName),
        amount: Math.max(0, num(raw.amount)),
        method: ["mpesa", "bank", "cash"].includes(method) ? method : "cash",
        reference: str(raw.reference) || null,
        paidOn: isDate(str(raw.paidOn)) ? str(raw.paidOn) : todayISO(),
        note: str(raw.note) || null,
      });
    }

    for (const raw of inRequests) {
      const type = str(raw.type) === "notice" ? "notice" : "request";
      const title = str(raw.title);
      if (!title) continue;
      const statusRaw = str(raw.status);
      const status =
        statusRaw === "resolved" || statusRaw === "sent" || statusRaw === "open"
          ? statusRaw
          : type === "notice"
            ? "sent"
            : "open";
      await tx.insert(requests).values({
        type,
        title,
        target: str(raw.target) || "All units",
        status,
        date: isDate(str(raw.date)) ? str(raw.date) : todayISO(),
        details: str(raw.details),
      });
    }

    await tx
      .insert(settings)
      .values({ id: 1, ...nextSettings, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.id,
        set: { ...nextSettings, updatedAt: new Date() },
      });
  });

  return getWorkspaceData();
}

/* --------------------------- tenant portal --------------------------- */

export async function submitTenantRequest(input: Record<string, unknown>) {
  const tenantId = num(input.tenantId);
  const title = str(input.title);
  const details = str(input.details);
  if (!tenantId) fail("Verify your account first.");
  if (!title) fail("Describe the issue in a short title.");
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
  if (!tenant) fail("Tenant account not found.");
  const [unit] = tenant.unitId
    ? await db.select().from(units).where(eq(units.id, tenant.unitId))
    : [];
  const target = unit ? `${tenant.name} · ${unit.unitNumber}` : tenant.name;
  return addRequest({ type: "request", title, details, target });
}

export type { WorkspaceData };
