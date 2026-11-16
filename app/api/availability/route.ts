// GET /api/availability: the open half-day blocks for in-person training over
// the next 30 days. This is the only place the Google Calendar call happens,
// and it happens on the server. It takes no parameters, so nobody can point it
// at a different calendar.

import { createAvailabilityHandler } from "@/lib/availability-route";
import { fetchBusyIntervals } from "@/lib/google-calendar";
import { fetchTakenSlots } from "@/lib/taken-slots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = createAvailabilityHandler({
  getBusy: fetchBusyIntervals,
  getTaken: fetchTakenSlots,
});
