"use client";

import { useTopPains } from "@/lib/admin-requests";

/** The 5 pains clients pick most often, across every request (not just the page or filter below). */
export default function TopPains() {
  const { state, pains } = useTopPains(5);
  const most = pains[0]?.count ?? 1;

  return (
    <section aria-labelledby="top-pains-heading" className="mt-6 rounded-2xl bg-white p-5 shadow-card sm:p-6">
      <h2 id="top-pains-heading" className="text-xl font-bold text-ink">
        Top pains
      </h2>
      <p className="mt-1 text-sm text-stone">Most common across all requests</p>

      {state === "loading" && (
        <p className="mt-4 text-sm text-stone" aria-live="polite">
          Loading…
        </p>
      )}
      {state === "error" && (
        <p className="mt-4 text-ink" role="alert">
          We couldn&apos;t load the top pains. Refresh the page to try again.
        </p>
      )}
      {state === "ready" && pains.length === 0 && (
        <p className="mt-4 text-ink">No pains yet. They appear once requests come in.</p>
      )}
      {pains.length > 0 && (
        <ol className="mt-4 space-y-3">
          {pains.map((pain, i) => (
            <li key={pain.id}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink">
                  <span className="mr-2 font-bold text-stone">{i + 1}.</span>
                  {pain.label}
                </span>
                <span className="font-bold whitespace-nowrap text-ink">
                  {pain.count} {pain.count === 1 ? "request" : "requests"}
                </span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-navy/10">
                <div
                  className="h-2 rounded-full bg-navy"
                  style={{ width: `${Math.max(4, (pain.count / most) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
