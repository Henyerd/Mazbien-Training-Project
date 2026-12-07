// GET /api/admin/requests?status=new&page=1: one page of requests, newest
// first, optionally only one status. Consultants only (401/403 otherwise).

import { fail, json, requireAdmin, serverError } from "@/lib/api";
import { toRequest, type Row } from "@/lib/request-row";
import { STATUSES } from "@/lib/requests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20; // keep in step with PAGE_SIZE in lib/admin-requests.ts

const LIST_COLUMNS =
  "id, request_type, created_at, status, contact_name, contact_email, company_name, team, headcount, package_id, starting_total";

export async function GET(request: Request): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;

  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "all";
  const page = Number(params.get("page") ?? "1");
  if (status !== "all" && !(STATUSES as readonly string[]).includes(status)) {
    return fail(400, `Status must be all or one of: ${STATUSES.join(", ")}.`);
  }
  if (!Number.isInteger(page) || page < 1) return fail(400, "Page must be a whole number from 1.");

  const from = (page - 1) * PAGE_SIZE;
  let query = caller.supabase
    .from("requests")
    .select(LIST_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE - 1);
  if (status !== "all") query = query.eq("status", status);

  const { data, count, error } = await query;
  // Asked for a page past the last one (for example from an old link).
  if (error?.code === "PGRST103") return fail(404, "That page is past the end of the list.");
  if (error || !data) return serverError("GET /api/admin/requests", error);
  return json({
    requests: data.map((row) => toRequest(row as Row)),
    total: count ?? data.length,
    page,
    pageSize: PAGE_SIZE,
  });
}
