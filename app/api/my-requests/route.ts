// GET /api/my-requests: the signed-in client's own requests, newest first:
// the ones sent while signed in, plus ones sent earlier with the same email.
// Signed in only (401 otherwise). Consultant notes and add-ons are never included.

import { json, requireUser, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLUMNS = "id, request_type, created_at, status, company_name, contact_name, package_id, starting_total";

/** Makes an email safe to use as an exact (case-insensitive) match in a LIKE filter. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export async function GET(): Promise<Response> {
  const caller = await requireUser();
  if (caller instanceof Response) return caller;
  const { supabase, user } = caller;

  // Consultants can read every request, so ask for this person's own explicitly.
  const [byAccount, byEmail] = await Promise.all([
    supabase.from("requests").select(COLUMNS).eq("user_id", user.id),
    user.email
      ? supabase.from("requests").select(COLUMNS).ilike("contact_email", escapeLike(user.email))
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (byAccount.error || byEmail.error) {
    return serverError("GET /api/my-requests", byAccount.error ?? byEmail.error);
  }

  const merged = new Map<string, { id: string; created_at: string }>();
  for (const row of [...(byAccount.data ?? []), ...(byEmail.data ?? [])]) merged.set(row.id, row);
  const requests = [...merged.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return json({ requests });
}
