// POST /api/requests: sends a client's request (reserve, call or custom plan).
// Open to everyone, signed in or not: clients get a quote without an account.
// If the caller is signed in, the database links the request to their account.
// The database function submit_request() re-checks every answer and works out
// the price itself, so nothing the browser sends can set a price.

import { fail, getCaller, json, readObject, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = new Set(["reserved", "call", "expert"]);

export async function POST(request: Request): Promise<Response> {
  const payload = await readObject(request);
  if (!payload || !TYPES.has(String(payload.request_type))) {
    return fail(400, "Send a request with a type of reserved, call or expert.");
  }
  const { supabase } = await getCaller();
  const { data, error } = await supabase.rpc("submit_request", { payload });
  if (error) {
    // The function rejects bad answers with a clear message (for example a missing email).
    if (error.code === "22023" || error.code === "P0001") return fail(400, error.message);
    return serverError("POST /api/requests", error);
  }
  return json(data, 201);
}
