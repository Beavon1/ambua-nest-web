import { ValidationError, submitTenantRequest } from "@/lib/actions";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  try {
    await submitTenantRequest(body);
    return Response.json({
      ok: true,
      message: "Request submitted. The caretaker will follow up shortly.",
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return Response.json({ ok: false, error: error.message }, { status: 422 });
    }
    console.error("POST /api/tenant/request failed", error);
    return Response.json(
      { ok: false, error: "Could not submit the request. Please try again." },
      { status: 500 },
    );
  }
}
