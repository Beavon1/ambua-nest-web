import {
  ValidationError,
  addPlot,
  addRequest,
  addTenant,
  addUnit,
  recordPayment,
  restoreBackup,
  saveSettings,
  toggleRequest,
  vacateTenant,
} from "@/lib/actions";
import { getWorkspaceData } from "@/lib/workspace";
import type { WorkspaceData } from "@/lib/types";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  addPlot: "Plot added.",
  addUnit: "Unit added.",
  addTenant: "Tenant onboarded and unit assigned.",
  vacateTenant: "Tenant marked as vacated and the unit released.",
  recordPayment: "Payment recorded.",
  addRequest: "Saved to requests & notices.",
  toggleRequest: "Status updated.",
  saveSettings: "Settings saved.",
  restoreBackup: "Backup restored.",
};

export async function GET() {
  try {
    const data = await getWorkspaceData();
    return Response.json({ ok: true, data });
  } catch (error) {
    console.error("GET /api/workspace failed", error);
    return Response.json(
      { ok: false, error: "Could not load the workspace." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const payload =
    body.payload && typeof body.payload === "object"
      ? (body.payload as Record<string, unknown>)
      : {};

  try {
    let data: WorkspaceData;
    switch (action) {
      case "addPlot":
        data = await addPlot(payload);
        break;
      case "addUnit":
        data = await addUnit(payload);
        break;
      case "addTenant":
        data = await addTenant(payload);
        break;
      case "vacateTenant":
        data = await vacateTenant(payload);
        break;
      case "recordPayment":
        data = await recordPayment(payload);
        break;
      case "addRequest":
        data = await addRequest(payload);
        break;
      case "toggleRequest":
        data = await toggleRequest(payload);
        break;
      case "saveSettings":
        data = await saveSettings(payload);
        break;
      case "restoreBackup":
        data = await restoreBackup(payload);
        break;
      default:
        return Response.json(
          { ok: false, error: `Unknown action: ${action || "(none)"}` },
          { status: 400 },
        );
    }
    return Response.json({
      ok: true,
      data,
      message: MESSAGES[action] ?? "Saved.",
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return Response.json({ ok: false, error: error.message }, { status: 422 });
    }
    console.error(`POST /api/workspace (${action}) failed`, error);
    return Response.json(
      { ok: false, error: "Something went wrong while saving. Please try again." },
      { status: 500 },
    );
  }
}
