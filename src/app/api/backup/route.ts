import { todayISO } from "@/lib/format";
import { getWorkspaceData } from "@/lib/workspace";
import type { BackupPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getWorkspaceData();
    const payload: BackupPayload = {
      app: "Ambua Nest Realty",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: data.settings,
      plots: data.plots,
      units: data.units,
      tenants: data.tenants,
      payments: data.payments,
      requests: data.requests,
    };
    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="ambua-nest-backup-${todayISO()}.json"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/backup failed", error);
    return Response.json(
      { ok: false, error: "Could not generate the backup." },
      { status: 500 },
    );
  }
}
