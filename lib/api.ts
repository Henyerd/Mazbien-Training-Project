// Shared pieces for the API routes in app/api. Server only.
//
// Every route answers in JSON and checks who is calling before it touches data:
//   requireUser()  -> 401 if nobody is signed in
//   requireAdmin() -> 401 if nobody is signed in, 403 if signed in but not a consultant
// The database's Row Level Security still applies underneath, because each
// route talks to Supabase as the signed-in person (their cookies), never with a
// master key. So a mistake in a route can't leak data the database would refuse.

import { cookies } from "next/headers";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { describeError } from "./safe-error";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A JSON reply that is never stored by a shared cache (answers depend on who asks). */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
}

/** A JSON error reply: { error: "message" }. */
export function fail(status: number, message: string): Response {
  return json({ error: message }, status);
}

/** Logs the real problem on the server and tells the caller only that it failed. */
export function serverError(where: string, error: unknown): Response {
  console.error(`[api] ${where}`, describeError(error));
  return fail(500, "Something went wrong. Try again.");
}

export interface Caller {
  supabase: SupabaseClient;
  user: User | null;
}

/** The Supabase client for this request (as the caller) and who the caller is, if anyone. */
export async function getCaller(): Promise<Caller> {
  const supabase = createClient(await cookies());
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user ?? null };
}

/** The signed-in caller, or a 401 reply to send back. */
export async function requireUser(): Promise<(Caller & { user: User }) | Response> {
  const caller = await getCaller();
  if (!caller.user) return fail(401, "Sign in to do this.");
  return caller as Caller & { user: User };
}

/** The signed-in consultant (admin), or a 401/403 reply to send back. */
export async function requireAdmin(): Promise<(Caller & { user: User }) | Response> {
  const caller = await requireUser();
  if (caller instanceof Response) return caller;
  const { data, error } = await caller.supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", caller.user.id)
    .maybeSingle();
  if (error) return serverError("admin check", error);
  if (!data) return fail(403, "Only Mazbien consultants can do this.");
  return caller;
}

/** Reads a JSON body that must be an object; null if it isn't. */
export async function readObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
