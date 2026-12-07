// GET /api/my-requests/:id: one of the signed-in client's own requests, in full
// (answers, quote and applied add-ons). Signed in only (401 otherwise), and the
// request must be theirs: 404 for anyone else's, consultants included, since
// this is the client view. Consultant notes are never selected here, so they
// cannot reach a client even by accident.

import { fail, json, requireUser, serverError, UUID } from "@/lib/api";
import { toRequest, type Row } from "@/lib/request-row";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Everything the client's own view shows. Deliberately not consultant_notes.
const COLUMNS =
  "id, request_type, created_at, status, contact_name, contact_email, contact_phone, message, " +
  "company_name, team, headcount, pain_other_text, blockers, blocker_other_text, hands_on_package_id, " +
  "ai_comfort, success_text, tried_text, delivery_id, slot_day, slot_part, ai_package_id, ai_rationale, " +
  "recommended_package_id, package_id, base_price, seat_fee, delivery_fee, starting_total, user_id, " +
  "request_pains(pain_id), applied_add_ons(add_on_id, price_at_apply)";

export async function GET(_request: Request, ctx: RouteContext<"/api/my-requests/[id]">): Promise<Response> {
  const caller = await requireUser();
  if (caller instanceof Response) return caller;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail(404, "No request with that id.");

  const { data, error } = await caller.supabase.from("requests").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) return serverError("GET /api/my-requests/:id", error);
  if (!data) return fail(404, "No request with that id.");

  // The database already limits a client to their own rows. This repeats the
  // check here so a consultant's wider access can't open someone else's
  // request through the client view.
  const row = data as unknown as Row;
  const mine =
    row.user_id === caller.user.id ||
    (!!caller.user.email &&
      String(row.contact_email ?? "").toLowerCase() === caller.user.email.toLowerCase());
  if (!mine) return fail(404, "No request with that id.");

  return json(toRequest(row));
}
