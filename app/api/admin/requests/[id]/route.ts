// GET   /api/admin/requests/:id  one request with its problems, add-ons and notes
// PATCH /api/admin/requests/:id  change its status: { "status": "contacted" }
// Consultants only (401/403 otherwise).

import { fail, json, readObject, requireAdmin, serverError, UUID } from "@/lib/api";
import { toRequest, type Row } from "@/lib/request-row";
import { STATUSES } from "@/lib/requests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/admin/requests/[id]">): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail(404, "No request with that id.");

  const { data, error } = await caller.supabase
    .from("requests")
    .select("*, request_pains(pain_id), applied_add_ons(add_on_id, price_at_apply), consultant_notes(notes)")
    .eq("id", id)
    .maybeSingle();
  if (error) return serverError("GET /api/admin/requests/:id", error);
  if (!data) return fail(404, "No request with that id.");
  return json(toRequest(data as Row));
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/requests/[id]">): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail(404, "No request with that id.");

  const body = await readObject(request);
  const status = body?.status;
  if (typeof status !== "string" || !(STATUSES as readonly string[]).includes(status)) {
    return fail(400, `Status must be one of: ${STATUSES.join(", ")}.`);
  }
  const { data, error } = await caller.supabase.from("requests").update({ status }).eq("id", id).select("id, status");
  if (error) return serverError("PATCH /api/admin/requests/:id", error);
  if (!data || data.length === 0) return fail(404, "No request with that id.");
  return json(data[0]);
}
