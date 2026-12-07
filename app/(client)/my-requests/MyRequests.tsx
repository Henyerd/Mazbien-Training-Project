"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useBlueprint } from "@/components/BlueprintProvider";
import Button from "@/components/Button";
import Container from "@/components/Container";
import StatusPill from "@/components/StatusPill";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { formatDate, type RequestStatus } from "@/lib/requests";

// Only what the page shows. Consultant notes and applied add-ons are never sent (see /api/my-requests).
interface Row {
  id: string;
  request_type: string;
  created_at: string;
  status: RequestStatus;
  company_name: string | null;
  contact_name: string;
  package_id: string | null;
  starting_total: number | string | null;
}

const th = "px-4 py-3 text-left text-sm font-bold text-stone";
const td = "px-4 py-4 align-top";

export default function MyRequests() {
  const { user, loading } = useAuth();
  const { getTier } = useBlueprint();
  const [result, setResult] = useState<{ userId: string; rows: Row[] | null } | null>(null);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    fetch("/api/my-requests", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`/api/my-requests failed: ${res.status}`);
        return res.json() as Promise<{ requests: Row[] }>;
      })
      .then(
        (data) => {
          if (!cancelled) setResult({ userId, rows: data.requests });
        },
        (error) => {
          console.error(error);
          if (!cancelled) setResult({ userId, rows: null });
        },
      );

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!loading && !user) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">My requests</h1>
        <p className="mt-4 text-lg text-ink">Sign in to see your requests.</p>
        <div className="mt-6">
          <Button href="/login?next=%2Fmy-requests">Sign in</Button>
        </div>
      </Container>
    );
  }

  const current = result && result.userId === userId ? result : null;
  const rows = current?.rows ?? [];

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">My requests</h1>

      {(loading || !current) && (
        <p className="mt-6 text-sm text-stone" aria-live="polite">
          Loading…
        </p>
      )}
      {current && current.rows === null && (
        <p className="mt-6 text-ink" role="alert">
          We couldn&apos;t load your requests. Refresh the page to try again.
        </p>
      )}

      {current && current.rows !== null && rows.length === 0 && (
        <div className="mt-6 max-w-xl rounded-2xl bg-white p-6 shadow-card sm:p-8">
          <p className="text-lg text-ink">
            No requests yet. Start your plan to get a recommendation.
          </p>
          <div className="mt-6">
            <Button href="/assess/team">Start</Button>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th scope="col" className={th}>Company</th>
                <th scope="col" className={th}>Package</th>
                <th scope="col" className={th}>Starting price</th>
                <th scope="col" className={th}>Status</th>
                <th scope="col" className={th}>Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-stone/20">
                  <td className={`${td} font-bold`}>
                    <Link
                      href={`/my-requests/${row.id}`}
                      className="text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy"
                    >
                      {row.company_name || row.contact_name || "Unnamed request"}
                    </Link>
                  </td>
                  <td className={td}>
                    {row.package_id ? (getTier(row.package_id)?.name ?? row.package_id) : "Custom plan"}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    {row.starting_total !== null
                      ? `${formatPrice(Number(row.starting_total))} ${CURRENCY}`
                      : "—"}
                  </td>
                  <td className={td}>
                    <StatusPill status={row.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}
