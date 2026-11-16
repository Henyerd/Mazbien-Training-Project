// Asks Google Calendar when the shared booking calendar is busy.
//
// SERVER ONLY. This reads the service account key from the environment and
// signs in with it. `import "server-only"` makes the build fail if any code
// that can run in a browser ever imports this file.
//
// It uses Google's freeBusy call, which returns only busy time ranges, never
// event titles or details.

import "server-only";
import { JWT } from "google-auth-library";
import type { BusyInterval } from "./availability";
import { AvailabilityConfigError, extractBusy, parseServiceAccount } from "./google-freebusy";

const FREEBUSY_URL = "https://www.googleapis.com/calendar/v3/freeBusy";
const FREEBUSY_SCOPE = "https://www.googleapis.com/auth/calendar.freebusy";

/** Longest we wait for Google (sign-in and answer together) before giving up. */
export const GOOGLE_TIMEOUT_MS = 5000;

let cachedClient: { key: string; client: JWT } | null = null;

/** One signed-in client per process, so the access token is reused until it expires. */
function getClient(): JWT {
  const base64 = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64;
  if (cachedClient && cachedClient.key === base64) return cachedClient.client;
  const account = parseServiceAccount(base64);
  const client = new JWT({ email: account.email, key: account.privateKey, scopes: [FREEBUSY_SCOPE] });
  cachedClient = { key: base64 as string, client };
  return client;
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Google Calendar did not answer within ${ms} ms`)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/** The busy time ranges on the booking calendar between `from` and `to`. Throws on any failure. */
export async function fetchBusyIntervals(from: Date, to: Date): Promise<BusyInterval[]> {
  const calendarId = process.env.GOOGLE_CALENDAR_ID?.trim();
  if (!calendarId) throw new AvailabilityConfigError("GOOGLE_CALENDAR_ID is not set");
  const client = getClient();

  const response = await withTimeout(
    client.request({
      url: FREEBUSY_URL,
      method: "POST",
      data: { timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: calendarId }] },
      timeout: GOOGLE_TIMEOUT_MS,
    }),
    GOOGLE_TIMEOUT_MS,
  );
  return extractBusy(response.data, calendarId);
}
