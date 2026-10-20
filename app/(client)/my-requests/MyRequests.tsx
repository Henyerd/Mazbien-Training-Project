"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useBlueprint } from "@/components/BlueprintProvider";
import Button from "@/components/Button";
import Container from "@/components/Container";
import StatusPill from "@/components/StatusPill";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { formatDate, type RequestStatus } from "@/lib/requests";
import { createClient } from "@/utils/supabase/client";

// Only what the page shows. Consultant notes and applied add-ons are never fetched.
const COLUMNS =
  "id, request_type, created_at, status, company_name, contact_name, package_id, starting_total";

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

/** Makes an email safe to use as an exact (case-insensitive) match in a LIKE filter. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const th = "px-4 py-3 text-left text-sm font-bold text-stone";
const td = "px-4 py-4 align-top";

export default function MyRequests() {
  const { user, loading } = useAuth();
  const { getTier } = useBlueprint();
  const supabase = useMemo(() => createClient(), []);
  const [result, setResult] = useState<{ userId: string; rows: Row[] | null } | null>(null);

  const userId = user?.id ?? null;
  const email = user?.email ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    // Admins can read every request, so ask for this person's own explicitly:
    // the ones saved under their account, and ones sent earlier with their email.
    Promise.all([
      supabase.from("requests").select(COLUMNS).eq("user_id", userId),
      email
        ? supabase.from("requests").select(COLUMNS).ilike("contact_email", escapeLike(email))
        : Promise.resolve({ data: [] as Row[], error: null }),
    ]).then(([byAccount, byEmail]) => {
      if (cancelled) return;
      if (byAccount.error || byEmail.error) {
        console.error(byAccount.error ?? byEmail.error);
        setResult({ userId, rows: null });
        return;
      }
      const merged = new Map<string, Row>();
      for (const row of [...(byAccount.data ?? []), ...(byEmail.data ?? [])] as Row[]) {
        merged.set(row.id, row);
      }
      const rows = [...merged.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
      setResult({ userId, rows });
    });

    return () => {
      cancelled = true;
    };
  }, [supabase, userId, email]);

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
                  <td className={`${td} font-bold text-ink`}>
                    {row.company_name || row.contact_name || "Unnamed request"}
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
