"use client";

// The admin pages' data. Every read and change goes through the API routes in
// app/api/admin, which check that the caller is a signed-in consultant before
// touching anything (401/403 otherwise). The database's own rules still apply
// underneath, so a non-admin gets no data even if they call a route directly.

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { QuoteRequest, RequestStatus } from "./requests";

/** GET a JSON API route. Throws with the HTTP status if it fails. */
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw Object.assign(new Error(`${url} failed: ${res.status}`), { status: res.status });
  return (await res.json()) as T;
}

/** Sends a change to an API route. Returns the response, or null if the network failed. */
async function send(url: string, method: string, body?: unknown): Promise<Response | null> {
  try {
    return await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return null;
  }
}

// ---- Who is signed in ----------------------------------------------------

export type AdminStatus = "loading" | "signed-out" | "not-admin" | "admin";

/**
 * Whether the visitor is signed in, and if so whether they are an admin.
 * This only decides what the page shows: the database enforces the real
 * rules, so a non-admin gets no data even if they skip this check.
 */
export function useAdminStatus(): AdminStatus {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return "loading";
  if (!user) return "signed-out";
  if (isAdmin === null) return "loading";
  return isAdmin ? "admin" : "not-admin";
}

// ---- The list ------------------------------------------------------------

export type LoadState = "loading" | "error" | "ready";

export const PAGE_SIZE = 20;

export type StatusFilter = "all" | RequestStatus;
export type StatusCounts = Record<StatusFilter, number>;

/**
 * One page of requests, newest first, optionally only one status. Only the
 * columns the list needs. `total` is how many requests match the filter, so the
 * page can show "21-40 of 57". "out-of-range" means the page is past the end.
 */
export function useRequestList(filter: StatusFilter, page: number) {
  const key = `${filter}:${page}`;
  const [result, setResult] = useState<{
    key: string;
    state: Exclude<LoadState, "loading"> | "out-of-range";
    requests: QuoteRequest[];
    total: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ status: filter, page: String(page) });
    getJson<{ requests: QuoteRequest[]; total: number }>(`/api/admin/requests?${params}`).then(
      (data) => {
        if (!cancelled) setResult({ key, state: "ready", requests: data.requests, total: data.total });
      },
      (error: Error & { status?: number }) => {
        if (cancelled) return;
        // 404: a page past the last one (for example from an old link).
        if (error.status === 404) {
          setResult({ key, state: "out-of-range", requests: [], total: 0 });
        } else {
          console.error(error);
          setResult({ key, state: "error", requests: [], total: 0 });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [filter, page, key]);

  const current = result?.key === key ? result : null;
  return {
    state: (current?.state ?? "loading") as LoadState | "out-of-range",
    requests: current?.requests ?? [],
    total: current?.total ?? 0,
  };
}

/** How many requests each status has (and all together). Null until loaded, or if it can't be. */
export function useStatusCounts(): StatusCounts | null {
  const [counts, setCounts] = useState<StatusCounts | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<StatusCounts>("/api/admin/requests/counts").then(
      (data) => {
        if (!cancelled) setCounts(data);
      },
      (error) => console.error(error),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return counts;
}

export interface PainCount {
  id: string;
  label: string;
  count: number;
}

/** The most common pains across all requests, most common first. */
export function useTopPains(limit = 5): { state: LoadState; pains: PainCount[] } {
  const [result, setResult] = useState<{ state: "error" | "ready"; pains: PainCount[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<{ pains: PainCount[] }>(`/api/admin/insights/pains?limit=${limit}`).then(
      (data) => {
        if (!cancelled) setResult({ state: "ready", pains: data.pains });
      },
      (error) => {
        console.error(error);
        if (!cancelled) setResult({ state: "error", pains: [] });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [limit]);

  return { state: result?.state ?? "loading", pains: result?.pains ?? [] };
}

// ---- One request ---------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One request with its pains, applied add-ons and consultant notes, plus the ways to change them. */
export function useRequestDetail(id: string) {
  const [state, setState] = useState<LoadState | "not-found">("loading");
  const [request, setRequest] = useState<QuoteRequest | null>(null);
  const [saveError, setSaveError] = useState(false);
  const validId = UUID.test(id);
  const base = `/api/admin/requests/${encodeURIComponent(id)}`;

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    getJson<QuoteRequest>(base).then(
      (data) => {
        if (cancelled) return;
        setRequest(data);
        setState("ready");
      },
      (error: Error & { status?: number }) => {
        if (cancelled) return;
        if (error.status === 404) {
          setState("not-found");
        } else {
          console.error(error);
          setState("error");
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [base, validId]);

  const setStatusValue = useCallback(
    async (status: RequestStatus) => {
      setSaveError(false);
      const res = await send(base, "PATCH", { status });
      if (!res?.ok) {
        setSaveError(true);
        return;
      }
      setRequest((r) => (r ? { ...r, status } : r));
    },
    [base],
  );

  /** Apply or remove an add-on. The server fills in the price when it is applied. */
  const toggleAddOn = useCallback(
    async (addOnId: string, apply: boolean) => {
      setSaveError(false);
      const url = `${base}/add-ons/${encodeURIComponent(addOnId)}`;
      const res = await send(url, apply ? "PUT" : "DELETE");
      if (!res?.ok) {
        setSaveError(true);
        return;
      }
      if (apply) {
        const applied = (await res.json()) as { id: string; price: number };
        setRequest((r) =>
          r
            ? {
                ...r,
                addOns: [...r.addOns.filter((a) => a.id !== addOnId), applied].sort((a, b) =>
                  a.id.localeCompare(b.id),
                ),
              }
            : r,
        );
      } else {
        setRequest((r) => (r ? { ...r, addOns: r.addOns.filter((a) => a.id !== addOnId) } : r));
      }
    },
    [base],
  );

  /** Returns true when the notes were saved. */
  const saveNotes = useCallback(
    async (notes: string) => {
      const res = await send(`${base}/notes`, "PUT", { notes });
      return !!res?.ok;
    },
    [base],
  );

  return {
    state: validId ? state : ("not-found" as const),
    request,
    saveError,
    setStatus: setStatusValue,
    toggleAddOn,
    saveNotes,
  };
}
