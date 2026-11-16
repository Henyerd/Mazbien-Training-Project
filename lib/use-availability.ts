"use client";

// Asks our own /api/availability route for the open in-person training blocks.
// The browser never talks to Google: the route does that, on the server.
//
// Anything other than a good list of slots (the route says "unavailable" or
// "none", the network fails, the answer is odd, or it takes longer than 8
// seconds) ends as "unavailable" or "none", and the intake carries on with
// "a consultant will confirm your date".

import { useEffect, useState } from "react";
import type { Slot } from "./availability";

export type AvailabilityState =
  | { status: "idle" | "loading" | "none" | "unavailable"; slots: [] }
  | { status: "ok"; slots: Slot[] };

const CLIENT_TIMEOUT_MS = 8000;

type Loaded = Exclude<AvailabilityState, { status: "idle" | "loading" }>;

async function load(signal: AbortSignal): Promise<Loaded> {
  try {
    const response = await fetch("/api/availability", { signal });
    if (!response.ok) return { status: "unavailable", slots: [] };
    const body = (await response.json()) as { status?: string; slots?: Slot[] };
    const slots = Array.isArray(body.slots)
      ? body.slots.filter(
          (s) => typeof s?.day === "string" && (s.part === "morning" || s.part === "afternoon") && typeof s.label === "string",
        )
      : [];
    return body.status === "ok" && slots.length > 0 ? { status: "ok", slots } : { status: "none", slots: [] };
  } catch {
    return { status: "unavailable", slots: [] };
  }
}

/** Loads the slots once `enabled` first becomes true, and keeps them while the page is open. */
export function useAvailability(enabled: boolean): AvailabilityState {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!enabled || loaded) return;
    let cancelled = false; // the page moved on: don't touch state
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    load(controller.signal).then((result) => {
      clearTimeout(timer);
      if (!cancelled) setLoaded(result);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, loaded]);

  if (!enabled) return { status: "idle", slots: [] };
  return loaded ?? { status: "loading", slots: [] };
}
