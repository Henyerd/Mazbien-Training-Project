"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import StatusPill from "@/components/StatusPill";
import { useBlueprint } from "@/components/BlueprintProvider";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import {
  PAGE_SIZE,
  useRequestList,
  useStatusCounts,
  type StatusFilter,
} from "@/lib/admin-requests";
import { formatDate, requestTitle, requestTypeLabel, STATUS_LABELS, STATUSES } from "@/lib/requests";
import TopPains from "./TopPains";

const FILTERS: StatusFilter[] = ["all", ...STATUSES];
const filterLabel = (f: StatusFilter) => (f === "all" ? "All" : STATUS_LABELS[f]);

function readFilter(value: string | null): StatusFilter {
  return FILTERS.find((f) => f === value) ?? "all";
}
function readPage(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

const th = "px-4 py-3 text-left text-sm font-bold text-stone";
const td = "px-4 py-4 align-top";

export default function QuotesList() {
  const { getTier } = useBlueprint();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // The filter and page live in the address, so Back from a request returns to the same spot.
  const filter = readFilter(params.get("status"));
  const page = readPage(params.get("page"));
  const { state, requests, total } = useRequestList(filter, page);
  const counts = useStatusCounts();

  function go(nextFilter: StatusFilter, nextPage: number, replace = false) {
    const next = new URLSearchParams();
    if (nextFilter !== "all") next.set("status", nextFilter);
    if (nextPage > 1) next.set("page", String(nextPage));
    const query = next.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    if (replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  }

  // A link to a page that no longer exists (fewer requests now) goes back to page 1.
  useEffect(() => {
    if (state === "out-of-range") router.replace(filter === "all" ? pathname : `${pathname}?status=${filter}`, { scroll: false });
  }, [state, router, pathname, filter]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstShown = (page - 1) * PAGE_SIZE + 1;
  const lastShown = firstShown + requests.length - 1;

  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Requests</h1>
      <p className="mt-4 rounded-2xl bg-white p-4 text-ink shadow-card">
        Live requests from the database.
      </p>

      <TopPains />

      <div role="group" aria-label="Filter by status" className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={active}
              onClick={() => !active && go(f, 1)}
              className={`inline-flex min-h-11 items-center rounded-full border-2 border-navy px-5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                active ? "bg-navy text-white" : "bg-white text-navy hover:bg-navy/10"
              }`}
            >
              {filterLabel(f)}
              {counts && <span className="ml-2 font-normal">{counts[f]}</span>}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-sm text-stone" aria-live="polite">
        {(state === "loading" || state === "out-of-range") && "Loading…"}
        {state === "error" && "We couldn't load the requests. Refresh the page to try again."}
        {state === "ready" &&
          (total === 0
            ? filter === "all"
              ? "No requests yet."
              : `No ${STATUS_LABELS[filter].toLowerCase()} requests.`
            : `Showing ${firstShown}–${lastShown} of ${total} ${total === 1 ? "request" : "requests"}`)}
      </p>

      <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full min-w-[820px] border-collapse">
          <thead>
            <tr>
              <th scope="col" className={th}>Company</th>
              <th scope="col" className={th}>Team</th>
              <th scope="col" className={th}>People</th>
              <th scope="col" className={th}>Package</th>
              <th scope="col" className={th}>Starting price</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Date</th>
            </tr>
          </thead>
          <tbody>
            {state === "ready" &&
              requests.map((request) => (
                <tr
                  key={request.id}
                  onClick={(e) => {
                    if (!(e.target as HTMLElement).closest("a")) {
                      router.push(`/admin/quotes/${request.id}`);
                    }
                  }}
                  className="cursor-pointer border-t border-stone/20 hover:bg-paper/60"
                >
                  <td className={td}>
                    <Link
                      href={`/admin/quotes/${request.id}`}
                      className="font-bold text-navy underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
                    >
                      {requestTitle(request)}
                    </Link>
                    <span className="mt-1 block text-sm text-stone">
                      {request.company && request.contactName ? `${request.contactName} · ` : ""}
                      {requestTypeLabel(request)}
                    </span>
                  </td>
                  <td className={td}>{request.team || "—"}</td>
                  <td className={td}>{request.headcount ?? "—"}</td>
                  <td className={td}>{request.tier ? (getTier(request.tier)?.name ?? request.tier) : "Custom plan"}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {request.startingPrice !== null
                      ? `${formatPrice(request.startingPrice)} ${CURRENCY}`
                      : "—"}
                  </td>
                  <td className={td}>
                    <StatusPill status={request.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(request.createdAt)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {state === "ready" && total > PAGE_SIZE && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center gap-4">
          <Button variant="secondary" disabled={page <= 1} onClick={() => go(filter, page - 1)}>
            Previous
          </Button>
          <span className="text-ink">
            Page {page} of {pageCount}
          </span>
          <Button variant="secondary" disabled={page >= pageCount} onClick={() => go(filter, page + 1)}>
            Next
          </Button>
        </nav>
      )}
    </Container>
  );
}
