// The pieces of the Google Calendar integration that don't touch the network:
// reading the credentials, reading Google's answer, and turning an error into
// something safe to log. Kept apart from lib/google-calendar.ts so they can be
// tested. Nothing here is imported by browser code.

import type { BusyInterval } from "./availability";

export interface ServiceAccount {
  email: string;
  privateKey: string;
}

/** Thrown when the setup (environment variables, sharing) is wrong, as opposed to Google being down. */
export class AvailabilityConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AvailabilityConfigError";
  }
}

/**
 * Reads the service account from GOOGLE_SERVICE_ACCOUNT_JSON_BASE64: the key file
 * Google gave you, as one base64 line. (Base64 because a raw key file has line
 * breaks that environment variables handle badly.) Error messages never include
 * any of the value.
 */
export function parseServiceAccount(base64: string | undefined): ServiceAccount {
  if (!base64 || base64.trim() === "") {
    throw new AvailabilityConfigError("GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 is not set");
  }
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(base64.trim(), "base64").toString("utf8"));
  } catch {
    throw new AvailabilityConfigError(
      "GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 is not base64 of a JSON key file",
    );
  }
  const record = (json ?? {}) as Record<string, unknown>;
  const email = record.client_email;
  const privateKey = record.private_key;
  if (typeof email !== "string" || typeof privateKey !== "string" || !privateKey.includes("PRIVATE KEY")) {
    throw new AvailabilityConfigError(
      "GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 decoded, but it is not a service account key (client_email / private_key missing)",
    );
  }
  return { email, privateKey };
}

interface FreeBusyResponse {
  calendars?: Record<string, { busy?: { start?: string; end?: string }[]; errors?: { domain?: string; reason?: string }[] }>;
}

/**
 * The busy times for one calendar out of Google's freeBusy answer.
 *
 * Important: Google answers HTTP 200 even when it cannot see the calendar
 * (not shared, wrong id), putting the problem in `errors` and an empty `busy`
 * list. Treating that as "nothing is busy" would offer every slot, so it is an error.
 */
export function extractBusy(data: unknown, calendarId: string): BusyInterval[] {
  const calendars = (data as FreeBusyResponse | undefined)?.calendars;
  const entry = calendars?.[calendarId] ?? (calendars ? Object.values(calendars)[0] : undefined);
  if (!entry) {
    throw new Error("Google's answer had no entry for the calendar");
  }
  if (entry.errors && entry.errors.length > 0) {
    const reasons = entry.errors.map((e) => `${e.domain ?? "?"}/${e.reason ?? "?"}`).join(", ");
    throw new AvailabilityConfigError(
      `Google could not read the calendar (${reasons}). Check the calendar id and that it is shared with the service account.`,
    );
  }
  if (!Array.isArray(entry.busy)) {
    throw new Error("Google's answer had no busy list for the calendar");
  }
  return entry.busy
    .filter((b): b is { start: string; end: string } => typeof b.start === "string" && typeof b.end === "string")
    .map((b) => ({ start: b.start, end: b.end }));
}

const SECRET_PATTERNS: [RegExp, string][] = [
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/g, "Bearer [removed]"],
  [/assertion=[^&\s"']+/g, "assertion=[removed]"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[private key removed]"],
  [/ya29\.[A-Za-z0-9._-]+/g, "[access token removed]"],
];

function scrub(text: string): string {
  return SECRET_PATTERNS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

/**
 * A loggable description of an error: what it was, Google's own explanation, and
 * the stack. Deliberately leaves out the request details that error objects from
 * the Google client carry (they include the access token), and scrubs anything
 * that looks like a token or key from the text that is kept.
 */
export function describeError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { error: scrub(String(error)) };
  const e = error as Error & { code?: unknown; status?: unknown; response?: { status?: number; data?: unknown } };
  let google: unknown;
  try {
    google = e.response?.data === undefined ? undefined : scrub(JSON.stringify(e.response.data));
  } catch {
    google = "[unreadable]";
  }
  return {
    name: e.name,
    message: scrub(e.message),
    code: e.code,
    status: e.status ?? e.response?.status,
    googleResponse: google,
    stack: e.stack ? scrub(e.stack) : undefined,
  };
}
