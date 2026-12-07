// PUT /api/admin/requests/:id/notes  saves the consultant's private notes:
// { "notes": "..." }. Clients never see these. Consultants only (401/403 otherwise).

import { fail, json, readObject, requireAdmin, serverError, UUID } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_NOTES = 5000;

export async function PUT(request: Request, ctx: RouteContext<"/api/admin/requests/[id]/notes">): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail(404, "No request with that id.");

  const body = await readObject(request);
  const notes = body?.notes;
  if (typeof notes !== "string") return fail(400, "Send { \"notes\": \"...\" }.");
  if (notes.length > MAX_NOTES) return fail(400, `Notes can be at most ${MAX_NOTES} characters.`);

  const { error } = await caller.supabase
    .from("consultant_notes")
    .upsert({ request_id: id, notes }, { onConflict: "request_id" });
  // 23503: the request doesn't exist.
  if (error?.code === "23503") return fail(404, "No request with that id.");
  if (error) return serverError("PUT /api/admin/requests/:id/notes", error);
  return json({ requestId: id, notes });
}
