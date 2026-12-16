import { phoneKey } from "@/lib/format";
import { getWorkspaceData } from "@/lib/workspace";
import type { Tenant } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const query = String(body.query ?? "").trim();
  if (!query) {
    return Response.json(
      { ok: false, error: "Enter your phone number, national ID or full name." },
      { status: 422 },
    );
  }

  const data = await getWorkspaceData();
  const active = data.tenants.filter((t) => t.status === "active");
  const digits = query.replace(/\D/g, "");
  const lowered = query.toLowerCase();

  let match: Tenant | undefined = active.find(
    (t) => t.idNumber && t.idNumber.toLowerCase() === lowered,
  );

  if (!match && digits.length >= 7) {
    const byPhone = active.filter((t) => phoneKey(t.phone) === phoneKey(query));
    if (byPhone.length === 1) match = byPhone[0];
  }

  if (!match) {
    const byName = active.filter((t) => t.name.toLowerCase().includes(lowered));
    if (byName.length > 1) {
      return Response.json(
        {
          ok: false,
          error:
            "More than one tenant matches that name. Use your phone number or national ID instead.",
        },
        { status: 422 },
      );
    }
    if (byName.length === 1) match = byName[0];
  }

  if (!match) {
    return Response.json(
      {
        ok: false,
        error:
          "No active tenancy matches those details. Confirm with the agency office that your record is up to date.",
      },
      { status: 404 },
    );
  }

  const tenant = match;
  const payments = data.payments.filter(
    (p) =>
      p.tenantId === tenant.id ||
      (p.tenantId == null && p.tenantName.toLowerCase() === tenant.name.toLowerCase()),
  );

  const plot = tenant.plotName.toLowerCase();
  const unit = tenant.unitNumber.toLowerCase();
  const name = tenant.name.toLowerCase();

  const notices = data.requests.filter((r) => {
    const target = r.target.toLowerCase();
    if (r.type === "notice") {
      return (
        target.startsWith("all") ||
        target.includes(plot) ||
        target.includes(name) ||
        (unit !== "—" && target.includes(unit))
      );
    }
    return target.includes(name);
  });

  return Response.json({
    ok: true,
    data: {
      tenant,
      payments,
      notices,
      settings: data.settings,
    },
  });
}
