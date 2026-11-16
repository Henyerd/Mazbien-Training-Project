// Which half-day blocks another request has already asked for. Read through the
// taken_slots() database function, which returns only dates and parts of day,
// never anything about who asked. Server only.

import "server-only";
import { createClient } from "@supabase/supabase-js";
import { slotKey } from "./availability";

/** Blocks (as slotKey strings) that an active request already holds. Throws on failure. */
export async function fetchTakenSlots(): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase isn't set up: the URL or publishable key is missing");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(4000) }) },
  });
  const { data, error } = await supabase.rpc("taken_slots");
  if (error) throw new Error(`taken_slots() failed: ${error.message}`);
  return (data as { slot_day: string; slot_part: string }[]).map((r) => slotKey(r.slot_day, r.slot_part));
}
