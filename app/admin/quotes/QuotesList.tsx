"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Container from "@/components/Container";
import StatusPill from "@/components/StatusPill";
import { useBlueprint } from "@/components/BlueprintProvider";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { clearDemoRequests, useAllRequests } from "@/lib/request-store";
import { formatDate, requestTitle, requestTypeLabel } from "@/lib/requests";

const th = "px-4 py-3 text-left text-sm font-bold text-stone";
const td = "px-4 py-4 align-top";

export default function QuotesList() {
  const { getTier } = useBlueprint();
  const { ready, saved, all } = useAllRequests();
  const router = useRouter();

  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Requests</h1>
      <p className="mt-4 rounded-2xl bg-white p-4 text-ink shadow-card">
        Requests are stored in this browser for the demo. Database and login come next.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone">
          {ready
            ? `${saved.length} saved from this browser, ${all.length - saved.length} samples`
            : "Loading…"}
        </p>
        <button
          type="button"
          onClick={clearDemoRequests}
          className="-mx-1 inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
        >
          Clear demo requests
        </button>
      </div>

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
            {ready &&
              all.map((request) => (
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
    </Container>
  );
}
