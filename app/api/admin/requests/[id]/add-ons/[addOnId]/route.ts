// PUT    /api/admin/requests/:id/add-ons/:addOnId  applies an add-on to a quote
// DELETE /api/admin/requests/:id/add-ons/:addOnId  removes it
// The database fills in the add-on's price when it is applied, so the browser
// never sets it. Consultants only (401/403 otherwise).

import { fail, json, requireAdmin, serverError, UUID } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = RouteContext<"/api/admin/requests/[id]/add-ons/[addOnId]">;

const ADD_ON_ID = /^[a-z0-9_-]{1,60}$/;

export async function PUT(_request: Request, ctx: Ctx): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;
  const { id, addOnId } = await ctx.params;
  if (!UUID.test(id) || !ADD_ON_ID.test(addOnId)) return fail(404, "No such request or add-on.");

  // Already applied: leave it as it is (applying twice is the same as once).
  const existing = await caller.supabase
    .from("applied_add_ons")
    .select("add_on_id, price_at_apply")
    .eq("request_id", id)
    .eq("add_on_id", addOnId)
    .maybeSingle();
  if (existing.error) return serverError("PUT add-on (read)", existing.error);
  if (existing.data) return json({ id: addOnId, price: Number(existing.data.price_at_apply) });

  const { data, error } = await caller.supabase
    .from("applied_add_ons")
    .insert({ request_id: id, add_on_id: addOnId })
    .select("add_on_id, price_at_apply")
    .single();
  // 23503: the request or add-on doesn't exist.
  if (error?.code === "23503") return fail(404, "No such request or add-on.");
  // P0001: a database rule said no (for example the package already includes this add-on).
  if (error?.code === "P0001") return fail(400, error.message);
  if (error || !data) return serverError("PUT add-on", error);
  return json({ id: addOnId, price: Number(data.price_at_apply) }, 201);
}

export async function DELETE(_request: Request, ctx: Ctx): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;
  const { id, addOnId } = await ctx.params;
  if (!UUID.test(id) || !ADD_ON_ID.test(addOnId)) return fail(404, "No such request or add-on.");

  const { error } = await caller.supabase
    .from("applied_add_ons")
    .delete()
    .eq("request_id", id)
    .eq("add_on_id", addOnId);
  if (error) return serverError("DELETE add-on", error);
  return new Response(null, { status: 204 });
}
