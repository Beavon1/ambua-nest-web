import { formatDate, initials, kes } from "@/lib/format";
import Link from "next/link";
import { getWorkspaceData } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Platform console · Ambua Nest Realty",
  description: "System-wide view of the rental workspace, collection and database health.",
};

export default async function PlatformPage() {
  const data = await getWorkspaceData();
  const { kpis, plots, units, tenants, payments, requests, settings } = data;

  const activeTenants = tenants.filter((t) => t.status === "active");

  const plotStats = plots.map((plot) => {
    const plotUnits = units.filter((u) => u.plotId === plot.id);
    const occupied = plotUnits.filter((u) => u.occupant).length;
    const plotTenants = activeTenants.filter((t) => t.plotName === plot.name);
    const expected = plotTenants.reduce((sum, t) => sum + t.rent, 0);
    const collected = payments
      .filter((p) => plotTenants.some((t) => t.id === p.tenantId))
      .reduce((sum, p) => sum + p.amount, 0);
    const arrears = plotTenants.reduce((sum, t) => sum + t.balance, 0);
    return {
      id: plot.id,
      name: plot.name,
      location: plot.location,
      unitCount: plotUnits.length,
      occupied,
      expected,
      collected,
      arrears,
    };
  });

  const arrears = activeTenants
    .filter((t) => t.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  const openRequests = requests.filter((r) => r.status === "open");

  const cards: { label: string; value: string; hint: string; tone?: "red" | "green" }[] = [
    {
      label: "Occupancy",
      value: `${kpis.occupancy}%`,
      hint: `${kpis.occupiedUnits}/${kpis.totalUnits} units let`,
      tone: "green",
    },
    {
      label: "Active tenancies",
      value: String(kpis.activeTenants),
      hint: `${kpis.plots} plots in the workspace`,
    },
    {
      label: "Collected this month",
      value: kes(kpis.collectedThisMonth),
      hint: `Expected ${kes(kpis.expectedMonthly)}/mo`,
      tone: "green",
    },
    {
      label: "Portfolio arrears",
      value: kes(kpis.arrears),
      hint: `${kpis.tenantsInArrears} tenant${kpis.tenantsInArrears === 1 ? "" : "s"} owing`,
      tone: kpis.arrears > 0 ? "red" : undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#062c1e] text-sm font-bold text-white">
            {initials(settings.agencyName)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight text-slate-900">
              Platform console
            </div>
            <div className="text-xs text-slate-500">
              {settings.agencyName} · {settings.agencyCode}
            </div>
          </div>
          <nav className="ml-auto flex items-center gap-2">
            <Link
              href="/tenant"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Tenant portal
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-[#062c1e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0a3d2a]"
            >
              Open workspace
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            System-wide snapshot
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Read-only roll-up of every plot, tenant and shilling handled by the workspace.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="text-xs font-medium text-slate-500">{card.label}</div>
              <div
                className={`mt-1 truncate text-xl font-semibold ${
                  card.tone === "red"
                    ? "text-red-600"
                    : card.tone === "green"
                      ? "text-emerald-800"
                      : "text-slate-900"
                }`}
              >
                {card.value}
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-400">{card.hint}</div>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Collection by plot</h2>
            <p className="text-xs text-slate-500">
              Expected monthly rent versus everything collected from current tenants.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  {["Plot", "Location", "Units", "Occupied", "Expected / mo", "Collected", "Arrears"].map(
                    (h) => (
                      <th key={h} className="whitespace-nowrap px-3 py-2.5 font-medium">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plotStats.map((stat) => (
                  <tr key={stat.id}>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {stat.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">{stat.location || "—"}</td>
                    <td className="px-3 py-2.5">{stat.unitCount}</td>
                    <td className="px-3 py-2.5">{stat.occupied}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{kes(stat.expected)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-emerald-800">
                      {kes(stat.collected)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-2.5 ${
                        stat.arrears > 0 ? "font-medium text-red-600" : "text-slate-400"
                      }`}
                    >
                      {stat.arrears > 0 ? kes(stat.arrears) : "—"}
                    </td>
                  </tr>
                ))}
                {plotStats.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-sm text-slate-500">
                      No plots in this workspace yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900">Arrears watchlist</h2>
            {arrears.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                Every active tenant is fully paid up.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {arrears.slice(0, 7).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-800">
                        {t.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {t.plotName} · {t.unitNumber} · {t.phone || "no phone"}
                      </div>
                    </div>
                    <div className="whitespace-nowrap text-sm font-semibold text-red-600">
                      {kes(t.balance)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Open requests ({openRequests.length})
            </h2>
            {openRequests.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                No open maintenance requests right now.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {openRequests.slice(0, 7).map((r) => (
                  <li key={r.id} className="py-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-medium text-slate-800">{r.title}</div>
                      <span className="whitespace-nowrap text-[11px] text-slate-400">
                        {formatDate(r.date)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{r.target}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">System health</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Database", "PostgreSQL · connected"],
              ["Snapshot rendered", new Date(data.generatedAt).toLocaleString()],
              ["Records held", `${units.length + tenants.length + payments.length} rows`],
              ["API surface", "/api/workspace · /api/backup · /api/tenant"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <dt className="text-[11px] uppercase tracking-wide text-slate-400">
                  {label}
                </dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-700">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="pb-8 text-center text-[11px] text-slate-400">
          {settings.poweredBy}
        </footer>
      </main>
    </div>
  );
}
