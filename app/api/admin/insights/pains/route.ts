// GET /api/admin/insights/pains?limit=5: the most common problems clients pick,
// most common first. Feeds the dashboard card. Consultants only (401/403 otherwise).

import { fail, json, requireAdmin, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PainCount {
  id: string;
  label: string;
  count: number;
}

export async function GET(request: Request): Promise<Response> {
  const caller = await requireAdmin();
  if (caller instanceof Response) return caller;

  const limit = Number(new URL(request.url).searchParams.get("limit") ?? "5");
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) return fail(400, "Limit must be from 1 to 50.");

  // Only problems still in the catalog are counted: an old request that picked a
  // retired problem keeps it, but it no longer shows on the dashboard.
  // The database hands back up to 1000 rows at a time, so read every page, then count.
  const tally = new Map<string, PainCount>();
  const CHUNK = 1000;
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await caller.supabase
      .from("request_pains")
      // !inner with the is_active filter leaves out problems that are no longer
      // offered, so the card matches the catalog a consultant is selling today.
      .select("request_id, pain_id, pains!inner(label, is_active)")
      .eq("pains.is_active", true)
      .order("request_id")
      .order("pain_id")
      .range(from, from + CHUNK - 1);
    if (error || !data) return serverError("GET /api/admin/insights/pains", error);
    for (const row of data as unknown as { pain_id: string; pains: { label: string } | null }[]) {
      const entry = tally.get(row.pain_id) ?? { id: row.pain_id, label: row.pains?.label ?? row.pain_id, count: 0 };
      entry.count += 1;
      tally.set(row.pain_id, entry);
    }
    if (data.length < CHUNK) break;
  }
  // Ties keep a steady order (by name) so the card doesn't shuffle between visits.
  const pains = [...tally.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
  return json({ pains });
}
