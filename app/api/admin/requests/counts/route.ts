// GET /api/admin/requests/counts: how many requests have each status, and all
// together. Consultants only (401/403 otherwise).

import { json, requireAdmin, serverError } from "@/lib/api";
import { STATUSES } from "@/lib/requests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;

  const results = await Promise.all(
    STATUSES.map((status) =>
      caller.supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", status),
    ),
  );
  const failed = results.find((r) => r.error || r.count === null);
  if (failed) return serverError("GET /api/admin/requests/counts", failed.error);

  const counts: Record<string, number> = { all: 0 };
  STATUSES.forEach((status, i) => {
    counts[status] = results[i].count ?? 0;
    counts.all += counts[status];
  });
  return json(counts);
}
