// The logic behind GET /api/availability, with the Google and database calls
// passed in, so it can be tested with fakes and so the route file stays tiny.
//
// Whatever goes wrong, the answer is an empty list of slots. The intake treats
// an empty list as "a consultant will confirm your date" and carries on.

import { bookingWindow, computeOpenSlots, type BusyInterval, type Slot } from "./availability";
import { describeError } from "./google-freebusy";

export type AvailabilityStatus = "ok" | "none" | "unavailable";

export interface AvailabilityResponse {
  status: AvailabilityStatus;
  slots: Slot[];
}

export interface AvailabilityDeps {
  getBusy: (from: Date, to: Date) => Promise<BusyInterval[]>;
  getTaken: () => Promise<string[]>;
  now?: () => Date;
  /** Where full errors go. Defaults to the server log. */
  log?: (message: string, details: Record<string, unknown>) => void;
  /** Longest to wait for the calendar before falling back. Defaults to 6 seconds. */
  timeoutMs?: number;
}

/** Rejects if `work` takes longer than `ms`, whatever the code behind it does. */
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Availability took longer than ${ms} ms`)), ms);
  });
  return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}

const defaultLog = (message: string, details: Record<string, unknown>) => console.error(message, details);

function json(body: AvailabilityResponse, status: number, cache: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": cache },
  });
}

export function createAvailabilityHandler(deps: AvailabilityDeps): () => Promise<Response> {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? defaultLog;
  const timeoutMs = deps.timeoutMs ?? 6000;

  return async function GET(): Promise<Response> {
    try {
      const at = now();
      const { from, to } = bookingWindow(at);

      const [busy, taken] = await Promise.all([
        withDeadline(deps.getBusy(from, to), timeoutMs),
        // Not being able to read the taken list shouldn't hide every slot: saving
        // re-checks it, and a clash just means a consultant confirms the date.
        withDeadline(deps.getTaken(), timeoutMs).catch((error: unknown) => {
          log("[availability] could not read taken slots; showing slots without them", describeError(error));
          return [] as string[];
        }),
      ]);

      const slots = computeOpenSlots(at, busy, taken);
      if (slots.length === 0) {
        return json({ status: "none", slots: [] }, 200, "public, s-maxage=60, stale-while-revalidate=120");
      }
      // A minute of caching keeps the number of Google calls low however many visitors there are.
      return json({ status: "ok", slots }, 200, "public, s-maxage=60, stale-while-revalidate=120");
    } catch (error) {
      log("[availability] could not load availability; the intake will fall back to a consultant confirming the date", describeError(error));
      return json({ status: "unavailable", slots: [] }, 503, "no-store");
    }
  };
}
