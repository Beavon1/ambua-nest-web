import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  payments,
  plots,
  requests,
  settings,
  tenants,
  units,
} from "@/db/schema";
import {
  currentMonthKey,
  monthKey,
  monthsElapsed,
  todayISO,
} from "@/lib/format";
import {
  DEFAULT_SETTINGS,
  type AgencySettings,
  type Kpis,
  type Payment,
  type Plot,
  type RequestNotice,
  type Tenant,
  type Unit,
  type WorkspaceData,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Date helpers used by the demo seed                                  */
/* ------------------------------------------------------------------ */

function monthDay(monthsBack: number, day: number) {
  const now = new Date();
  const base = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1),
  );
  const maxDay = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0),
  ).getUTCDate();
  base.setUTCDate(Math.min(day, maxDay));
  const iso = base.toISOString().slice(0, 10);
  // Never seed a payment in the future.
  return iso > todayISO() ? todayISO() : iso;
}

function daysAgo(days: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

const MOVE_IN = (monthsBack: number) => monthDay(monthsBack, 1);

/* ------------------------------------------------------------------ */
/* Seed                                                                */
/* ------------------------------------------------------------------ */

const SEED_TENANTS: Array<{
  name: string;
  phone: string;
  idNumber: string;
  unitNumber: string;
  rent: number;
  monthsIn: number;
  monthsPaid: number;
  status?: "active" | "vacated";
}> = [
  // monthsIn = months since the move-in month; rent is due for every month
  // occupied (move-in month inclusive), so a cleared tenant has monthsPaid = monthsIn + 1.
  { name: "Grace Wanjiku", phone: "+254712345678", idNumber: "28471920", unitNumber: "A1", rent: 12000, monthsIn: 9, monthsPaid: 10 },
  { name: "Peter Kipchoge", phone: "+254701122334", idNumber: "30112233", unitNumber: "A2", rent: 12000, monthsIn: 7, monthsPaid: 7 },
  { name: "Mary Atieno", phone: "+254733445566", idNumber: "32556677", unitNumber: "A3", rent: 12000, monthsIn: 4, monthsPaid: 5 },
  { name: "Samuel Kariuki", phone: "+254722556677", idNumber: "21998877", unitNumber: "A4", rent: 14000, monthsIn: 12, monthsPaid: 11 },
  { name: "Faith Chebet", phone: "+254711889900", idNumber: "34990011", unitNumber: "B1", rent: 9500, monthsIn: 6, monthsPaid: 7 },
  { name: "Brian Omondi", phone: "+254799001122", idNumber: "35667788", unitNumber: "B2", rent: 9500, monthsIn: 3, monthsPaid: 3 },
  { name: "Lucy Njeri", phone: "+254720334455", idNumber: "27665544", unitNumber: "C1", rent: 18000, monthsIn: 5, monthsPaid: 6 },
  { name: "Dennis Mutua", phone: "+254745667788", idNumber: "36778899", unitNumber: "C2", rent: 18000, monthsIn: 2, monthsPaid: 3 },
  // Vacated tenant: history stops the month before the current one.
  { name: "Alice Wafula", phone: "+254768990011", idNumber: "25889900", unitNumber: "B3", rent: 11000, monthsIn: 11, monthsPaid: 8, status: "vacated" },
];

async function seedDemoWorkspace() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(4815162342)`);
    const existing = await tx
      .select({ id: settings.id })
      .from(settings)
      .where(eq(settings.id, 1));
    if (existing.length > 0) return;

    await tx.insert(settings).values({
      id: 1,
      agencyName: DEFAULT_SETTINGS.agencyName,
      agencyCode: DEFAULT_SETTINGS.agencyCode,
      tagline: DEFAULT_SETTINGS.tagline,
      tillNumber: "5421876",
      tillName: DEFAULT_SETTINGS.tillName,
      paybill: "522533",
      billingPhone: "+254712000111",
      poweredBy: DEFAULT_SETTINGS.poweredBy,
    });

    const insertedPlots = await tx
      .insert(plots)
      .values([
        { name: "Elgon View Apartments", location: "Kapsoya, Eldoret" },
        { name: "Kapsoya Court", location: "Kapsoya, Eldoret" },
        { name: "Riverside Annex", location: "Riverside, Eldoret" },
      ])
      .returning({ id: plots.id, name: plots.name });

    const plotByName = new Map(insertedPlots.map((p) => [p.name, p.id]));
    const unitSeed: Array<{ plot: string; unitNumber: string; rent: number }> = [
      { plot: "Elgon View Apartments", unitNumber: "A1", rent: 12000 },
      { plot: "Elgon View Apartments", unitNumber: "A2", rent: 12000 },
      { plot: "Elgon View Apartments", unitNumber: "A3", rent: 12000 },
      { plot: "Elgon View Apartments", unitNumber: "A4", rent: 14000 },
      { plot: "Kapsoya Court", unitNumber: "B1", rent: 9500 },
      { plot: "Kapsoya Court", unitNumber: "B2", rent: 9500 },
      { plot: "Kapsoya Court", unitNumber: "B3", rent: 11000 },
      { plot: "Riverside Annex", unitNumber: "C1", rent: 18000 },
      { plot: "Riverside Annex", unitNumber: "C2", rent: 18000 },
      { plot: "Riverside Annex", unitNumber: "C3", rent: 22000 },
    ];

    const insertedUnits = await tx
      .insert(units)
      .values(
        unitSeed.map((u) => ({
          plotId: plotByName.get(u.plot)!,
          unitNumber: u.unitNumber,
          rent: u.rent,
        })),
      )
      .returning({ id: units.id, unitNumber: units.unitNumber });

    const unitByNumber = new Map(insertedUnits.map((u) => [u.unitNumber, u.id]));
    const methods = ["mpesa", "mpesa", "bank", "mpesa", "cash"] as const;

    let paymentCursor = 0;
    for (const t of SEED_TENANTS) {
      const unitId = unitByNumber.get(t.unitNumber) ?? null;
      const status = t.status ?? "active";
      const inserted = await tx
        .insert(tenants)
        .values({
          name: t.name,
          phone: t.phone,
          idNumber: t.idNumber,
          unitId: status === "active" ? unitId : null,
          rent: t.rent,
          moveInDate: MOVE_IN(t.monthsIn),
          status,
        })
        .returning({ id: tenants.id });
      const tenantId = inserted[0].id;

      // Vacated tenants have no payment in the current month.
      const offset = status === "vacated" ? 1 : 0;
      const rows = Array.from({ length: t.monthsPaid }, (_, i) => {
        const monthsBack = t.monthsPaid - 1 - i + offset;
        const method = methods[paymentCursor % methods.length];
        paymentCursor += 1;
        const reference =
          method === "mpesa"
            ? `Q${(tenantId * 7919 + i * 104729).toString(36).toUpperCase().padStart(4, "0")}${String.fromCharCode(65 + ((tenantId + i) % 26))}K`
            : method === "bank"
              ? `KCB-${(1000 + tenantId * 37 + i).toString()}`
              : null;
        return {
          tenantId,
          tenantName: t.name,
          amount: t.rent,
          method,
          reference,
          paidOn: monthDay(monthsBack, 5),
          note: i === 0 ? "Move-in deposit and first month" : null,
        };
      });
      if (rows.length > 0) await tx.insert(payments).values(rows);
    }

    await tx.insert(requests).values([
      {
        type: "notice",
        title: "Water rationing on Saturday",
        target: "Elgon View Apartments",
        status: "sent",
        date: daysAgo(3),
        details:
          "Eldoret Water & Sanitation will shut the main line from 8:00am to 4:00pm on Saturday for scheduled maintenance. Please store enough water.",
      },
      {
        type: "notice",
        title: "Rent due reminder — end of month",
        target: "All units",
        status: "sent",
        date: daysAgo(6),
        details:
          "Kindly clear your rent balance by the 5th. Pay via M-Pesa till or bank transfer and share the confirmation message.",
      },
      {
        type: "request",
        title: "Leaking kitchen tap",
        target: "Peter Kipchoge · A2",
        status: "open",
        date: daysAgo(1),
        details: "The kitchen tap drips constantly and the sink drains slowly.",
      },
      {
        type: "request",
        title: "Gate motor not responding",
        target: "All units",
        status: "open",
        date: daysAgo(2),
        details: "The electric gate stays halfway open when using the remote.",
      },
      {
        type: "request",
        title: "Broken window latch",
        target: "Faith Chebet · B1",
        status: "resolved",
        date: daysAgo(9),
        details: "Latch replaced and window now closes properly.",
      },
    ]);
  });
}

/* ------------------------------------------------------------------ */
/* Read + derive                                                       */
/* ------------------------------------------------------------------ */

export async function getWorkspaceData(): Promise<WorkspaceData> {
  await seedDemoWorkspace();

  const [settingsRow] = await db
    .select()
    .from(settings)
    .where(eq(settings.id, 1));

  const [plotRows, unitRows, tenantRows, paymentRows, requestRows] =
    await Promise.all([
      db.select().from(plots).orderBy(asc(plots.id)),
      db.select().from(units).orderBy(asc(units.id)),
      db.select().from(tenants).orderBy(asc(tenants.id)),
      db
        .select()
        .from(payments)
        .orderBy(desc(payments.paidOn), desc(payments.id)),
      db
        .select()
        .from(requests)
        .orderBy(desc(requests.date), desc(requests.id)),
    ]);

  const agencySettings: AgencySettings = settingsRow
    ? {
        agencyName: settingsRow.agencyName,
        agencyCode: settingsRow.agencyCode,
        tagline: settingsRow.tagline,
        tillNumber: settingsRow.tillNumber,
        tillName: settingsRow.tillName,
        paybill: settingsRow.paybill,
        billingPhone: settingsRow.billingPhone,
        poweredBy: settingsRow.poweredBy,
      }
    : { ...DEFAULT_SETTINGS };

  const plotNameById = new Map(plotRows.map((p) => [p.id, p.name]));
  const unitById = new Map(unitRows.map((u) => [u.id, u]));

  const paidByTenant = new Map<number, number>();
  for (const p of paymentRows) {
    if (p.tenantId == null) continue;
    paidByTenant.set(p.tenantId, (paidByTenant.get(p.tenantId) ?? 0) + p.amount);
  }

  const activeTenantByUnit = new Map<number, string>();
  for (const t of tenantRows) {
    if (t.status === "active" && t.unitId != null) {
      activeTenantByUnit.set(t.unitId, t.name);
    }
  }

  const tenantList: Tenant[] = tenantRows
    .map((t) => {
      const unit = t.unitId != null ? unitById.get(t.unitId) : undefined;
      const totalPaid = paidByTenant.get(t.id) ?? 0;
      const expected =
        t.status === "active" ? t.rent * monthsElapsed(t.moveInDate) : 0;
      const balance =
        t.status === "active" ? Math.max(0, expected - totalPaid) : 0;
      return {
        id: t.id,
        name: t.name,
        phone: t.phone,
        idNumber: t.idNumber,
        rent: t.rent,
        moveInDate: t.moveInDate,
        status: t.status,
        unitId: t.unitId,
        plotName: unit ? (plotNameById.get(unit.plotId) ?? "Unassigned") : "Unassigned",
        unitNumber: unit ? unit.unitNumber : "—",
        balance,
        totalPaid,
      };
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "active" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const tenantNameById = new Map(tenantList.map((t) => [t.id, t.name]));

  const unitList: Unit[] = unitRows.map((u) => {
    const occupant = activeTenantByUnit.get(u.id) ?? null;
    const occupantTenant = tenantList.find(
      (t) => t.status === "active" && t.unitId === u.id,
    );
    return {
      id: u.id,
      plotId: u.plotId,
      plotName: plotNameById.get(u.plotId) ?? "Plot",
      unitNumber: u.unitNumber,
      rent: u.rent,
      occupant,
      occupantId: occupantTenant?.id ?? null,
    };
  });

  const plotList: Plot[] = plotRows.map((p) => ({
    id: p.id,
    name: p.name,
    location: p.location,
    unitCount: unitList.filter((u) => u.plotId === p.id).length,
  }));

  const paymentList: Payment[] = paymentRows.map((p) => ({
    id: p.id,
    tenantId: p.tenantId,
    tenantName:
      (p.tenantId != null ? tenantNameById.get(p.tenantId) : undefined) ||
      p.tenantName ||
      "Tenant",
    amount: p.amount,
    method: p.method,
    reference: p.reference,
    paidOn: p.paidOn,
    note: p.note,
  }));

  const requestList: RequestNotice[] = requestRows.map((r) => ({
    id: r.id,
    type: r.type === "notice" ? "notice" : "request",
    title: r.title,
    target: r.target,
    status: r.status as RequestNotice["status"],
    date: r.date,
    details: r.details,
  }));

  const kpis = computeKpis({
    plots: plotList,
    units: unitList,
    tenants: tenantList,
    payments: paymentList,
  });

  return {
    settings: agencySettings,
    plots: plotList,
    units: unitList,
    tenants: tenantList,
    payments: paymentList,
    requests: requestList,
    kpis,
    generatedAt: new Date().toISOString(),
  };
}

export function computeKpis(input: {
  plots: Plot[];
  units: Unit[];
  tenants: Tenant[];
  payments: Payment[];
}): Kpis {
  const totalUnits = input.units.length;
  const occupiedUnits = input.units.filter((u) => Boolean(u.occupant)).length;
  const activeTenants = input.tenants.filter((t) => t.status === "active");
  const expectedMonthly = activeTenants.reduce(
    (sum, t) => sum + (Number(t.rent) || 0),
    0,
  );
  const thisMonth = currentMonthKey();
  const collectedThisMonth = input.payments
    .filter((p) => monthKey(p.paidOn) === thisMonth)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const collectedTotal = input.payments.reduce(
    (sum, p) => sum + (Number(p.amount) || 0),
    0,
  );
  const owing = activeTenants.filter((t) => t.balance > 0);
  const arrears = owing.reduce((sum, t) => sum + t.balance, 0);
  return {
    plots: input.plots.length,
    totalUnits,
    occupiedUnits,
    vacantUnits: Math.max(0, totalUnits - occupiedUnits),
    activeTenants: activeTenants.length,
    expectedMonthly,
    collectedThisMonth,
    collectedTotal,
    arrears,
    tenantsInArrears: owing.length,
    occupancy: totalUnits ? Math.round((occupiedUnits / totalUnits) * 100) : 0,
  };
}

export async function getSettingsRow(): Promise<AgencySettings> {
  const data = await getWorkspaceData();
  return data.settings;
}
