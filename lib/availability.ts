// Consultant availability for in-person training: which half-day blocks are
// open. Pure functions only (no Google, no database), so they run anywhere and
// can be tested on their own. The Google call lives in lib/google-calendar.ts
// (server only) and the route in app/api/availability/route.ts.
//
// Blocks: Monday to Friday, 9:00 am-1:00 pm and 1:00-5:00 pm, Mountain Time.
// A block is open when nothing busy overlaps it and nobody has already asked
// for it. Today is never offered: the earliest block is tomorrow morning.
//
// A booking is saved as a local DATE plus "morning" or "afternoon", never as a
// clock time. Only the server route needs a time zone (to compare a block with
// Google's exact timestamps), so the database and the pages never have to agree
// about time zone rules.

/**
 * The zone the 9-5 hours are read in. Time zone rules change (Alberta's has been
 * in the news), so this is the one place to change if "Mountain Time" ever needs
 * to mean something else, for example "America/Denver".
 */
export const BOOKING_TIMEZONE = "America/Edmonton";

/** How far ahead clients can book, counted in days from today. */
export const BOOKING_WINDOW_DAYS = 30;

const BLOCKS = [
  { part: "morning", startHour: 9, endHour: 13, hours: "9:00 am–1:00 pm", name: "Morning" },
  { part: "afternoon", startHour: 13, endHour: 17, hours: "1:00 pm–5:00 pm", name: "Afternoon" },
] as const;

export type SlotPart = (typeof BLOCKS)[number]["part"];

export const SLOT_PARTS: SlotPart[] = BLOCKS.map((b) => b.part);

export interface Slot {
  /** Local (Mountain) date, e.g. "2026-11-17". */
  day: string;
  part: SlotPart;
  /** e.g. "Tue, Nov 17 · Morning (9:00 am–1:00 pm MT)" */
  label: string;
}

export interface BusyInterval {
  /** ISO times, as Google returns them. */
  start: string;
  end: string;
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** How a block is identified when comparing: "2026-11-17|morning". */
export function slotKey(day: string, part: string): string {
  return `${day}|${part}`;
}

// ---- Labels (no time zone involved: the date is already local and the hours are fixed) ----

/** "Tue, Nov 17" for a "YYYY-MM-DD" date, or "" if it isn't one. */
export function dayLabel(day: string): string {
  if (!DAY_PATTERN.test(day)) return "";
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

/** "Tue, Nov 17 · Morning (9:00 am–1:00 pm MT)", or "" if the date or part isn't valid. */
export function slotLabel(day: string, part: string): string {
  const block = BLOCKS.find((b) => b.part === part);
  const date = dayLabel(day);
  if (!block || !date) return "";
  return `${date} · ${block.name} (${block.hours} MT)`;
}

// ---- Time zone helpers (no libraries: Intl knows the zone's rules) ----------------------

function wallClock(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** How far the zone's clocks are ahead of UTC at this moment, in ms (negative for Mountain Time). */
function offsetMs(date: Date, timeZone: string): number {
  const p = wallClock(date, timeZone);
  const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wallAsUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The UTC moment at which the clocks in `timeZone` read this date and time. */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let result = guess - offsetMs(new Date(guess), timeZone);
  // The offset can differ at the corrected moment (around a clock change): settle once more.
  result = guess - offsetMs(new Date(result), timeZone);
  return new Date(result);
}

const pad = (n: number) => String(n).padStart(2, "0");

// ---- The slots -----------------------------------------------------------------------------

/** The stretch of time the calendar is asked about: tomorrow 00:00 to the day after the last bookable day. */
export function bookingWindow(
  now: Date,
  timeZone: string = BOOKING_TIMEZONE,
): { from: Date; to: Date } {
  const today = wallClock(now, timeZone);
  // Calendar-day arithmetic in UTC is safe: only the date part is used.
  const first = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const after = new Date(Date.UTC(today.year, today.month - 1, today.day + BOOKING_WINDOW_DAYS + 1));
  const at = (d: Date) =>
    zonedTimeToUtc(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 0, 0, timeZone);
  return { from: at(first), to: at(after) };
}

/**
 * Every open half-day block from tomorrow through the next 30 days, soonest first.
 * `busy` is what the calendar says is taken; `taken` is blocks another request has
 * already asked for, as slotKey() strings.
 */
export function computeOpenSlots(
  now: Date,
  busy: BusyInterval[],
  taken: Iterable<string> = [],
  timeZone: string = BOOKING_TIMEZONE,
): Slot[] {
  const busyRanges = busy
    .map((b) => [new Date(b.start).getTime(), new Date(b.end).getTime()] as const)
    .filter(([s, e]) => !Number.isNaN(s) && !Number.isNaN(e));
  const takenKeys = new Set(taken);

  const today = wallClock(now, timeZone);
  const slots: Slot[] = [];

  for (let offset = 1; offset <= BOOKING_WINDOW_DAYS; offset++) {
    const date = new Date(Date.UTC(today.year, today.month - 1, today.day + offset));
    const weekday = date.getUTCDay(); // 0 Sunday ... 6 Saturday
    if (weekday === 0 || weekday === 6) continue;

    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    const day = `${y}-${pad(m)}-${pad(d)}`;

    for (const block of BLOCKS) {
      if (takenKeys.has(slotKey(day, block.part))) continue;

      const s = zonedTimeToUtc(y, m, d, block.startHour, 0, timeZone).getTime();
      const e = zonedTimeToUtc(y, m, d, block.endHour, 0, timeZone).getTime();
      // Overlap means any busy time that starts before the block ends and ends after it starts.
      if (busyRanges.some(([bs, be]) => bs < e && be > s)) continue;

      slots.push({ day, part: block.part, label: slotLabel(day, block.part) });
    }
  }
  return slots;
}
