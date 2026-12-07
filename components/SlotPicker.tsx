"use client";

import { useState } from "react";
import type { Slot } from "@/lib/availability";
import type { AvailabilityState } from "@/lib/use-availability";

const FIRST_DAYS_SHOWN = 8;

interface Day {
  day: string;
  heading: string;
  options: Slot[];
}

/** Groups the flat list of blocks into days, keeping order. The heading is the label's date part. */
function groupByDay(slots: Slot[]): Day[] {
  const days: Day[] = [];
  for (const slot of slots) {
    let group = days.at(-1);
    if (!group || group.day !== slot.day) {
      group = { day: slot.day, heading: slot.label.split(" · ")[0], options: [] };
      days.push(group);
    }
    group.options.push(slot);
  }
  return days;
}

/**
 * Lets the client pick one of the open half-day blocks for in-person training.
 * When there are none to show (loading, or no slots for any reason) it says that
 * a consultant will confirm the date, and the client can carry on.
 */
export default function SlotPicker({
  availability,
  day,
  part,
  onChange,
}: {
  availability: AvailabilityState;
  day: string;
  part: string;
  onChange: (slot: Slot) => void;
}) {
  const [showAll, setShowAll] = useState(false);

  if (availability.status === "idle") return null;

  return (
    <fieldset aria-describedby="slot-note">
      <legend className="text-xl font-bold text-ink">Pick a date for your training</legend>
      <p id="slot-note" className="mt-2 text-stone">
        A consultant comes to you. Each block is half a day, in Mountain Time (MT).
      </p>

      <div aria-live="polite">
        {availability.status === "loading" && (
          <p className="mt-4 text-stone">Checking available dates…</p>
        )}
        {(availability.status === "none" || availability.status === "unavailable") && (
          <p className="mt-4 rounded-2xl bg-white p-5 text-ink shadow-card">
            A consultant will confirm your date.
          </p>
        )}
      </div>

      {availability.status === "ok" && (
        <SlotList slots={availability.slots} day={day} part={part} showAll={showAll} onShowAll={() => setShowAll(true)} onChange={onChange} />
      )}
    </fieldset>
  );
}

function SlotList({
  slots,
  day,
  part,
  showAll,
  onShowAll,
  onChange,
}: {
  slots: Slot[];
  day: string;
  part: string;
  showAll: boolean;
  onShowAll: () => void;
  onChange: (slot: Slot) => void;
}) {
  const days = groupByDay(slots);
  // A date picked earlier, further down the list, keeps the list open so it can be seen.
  const pickedIndex = days.findIndex((d) => d.day === day);
  const expanded = showAll || pickedIndex >= FIRST_DAYS_SHOWN;
  const visible = expanded ? days : days.slice(0, FIRST_DAYS_SHOWN);

  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {visible.map((d) => (
          <div key={d.day} className="rounded-2xl bg-white p-4 shadow-card">
            <p className="font-bold text-ink">{d.heading}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {d.options.map((slot) => {
                const checked = slot.day === day && slot.part === part;
                return (
                  <label
                    key={slot.part}
                    className={`flex cursor-pointer flex-col gap-1 rounded-xl border-2 px-3 py-2.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy ${
                      checked ? "border-navy bg-navy/5" : "border-stone/30 hover:border-navy/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="training-slot"
                      value={`${slot.day}|${slot.part}`}
                      checked={checked}
                      onChange={() => onChange(slot)}
                      className="sr-only"
                    />
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          checked ? "border-navy" : "border-stone/50"
                        }`}
                      >
                        {checked && <span className="h-2.5 w-2.5 rounded-full bg-navy" />}
                      </span>
                      <span className="font-bold text-ink">
                        {slot.part === "morning" ? "Morning" : "Afternoon"}
                      </span>
                    </span>
                    <span className="pl-7 text-sm whitespace-nowrap text-stone">
                      {slot.part === "morning" ? "9 am–1 pm" : "1 pm–5 pm"}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {!expanded && days.length > FIRST_DAYS_SHOWN && (
        <button
          type="button"
          onClick={onShowAll}
          className="mt-4 inline-flex min-h-11 items-center rounded-lg px-1 font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          Show more dates
        </button>
      )}
    </>
  );
}
