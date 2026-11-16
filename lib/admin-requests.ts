"use client";

// Reads and updates requests in the database for the admin pages. Everything
// here runs as the signed-in user, so the database's security rules decide
// what comes back: only admins can read all requests or change anything.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { createClient } from "@/utils/supabase/client";
import { STATUSES, type QuoteRequest, type RequestStatus, type RequestType } from "./requests";

type Row = Record<string, unknown>;

const text = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** Turns a requests row (with its pains, add-ons and notes attached) into a QuoteRequest. */
function toRequest(row: Row): QuoteRequest {
  const pains = (row.request_pains as Row[] | undefined) ?? [];
  const addOns = (row.applied_add_ons as Row[] | undefined) ?? [];
  // The notes row is one-to-one, so it comes back as an object (or a one-item list).
  const notes = row.consultant_notes;
  const noteRow = (Array.isArray(notes) ? notes[0] : notes) as Row | null | undefined;

  return {
    id: text(row.id),
    type: text(row.request_type) as RequestType,
    createdAt: text(row.created_at),
    status: text(row.status) as RequestStatus,
    contactName: text(row.contact_name),
    contactEmail: text(row.contact_email),
    contactPhone: text(row.contact_phone),
    message: text(row.message),
    company: text(row.company_name),
    team: text(row.team),
    headcount: num(row.headcount),
    pains: pains.map((p) => text(p.pain_id)),
    painOther: text(row.pain_other_text),
    blockers: list(row.blockers),
    blockerOther: text(row.blocker_other_text),
    handsOn: text(row.hands_on_package_id),
    aiUse: text(row.ai_comfort),
    success: text(row.success_text),
    tried: text(row.tried_text),
    delivery: text(row.delivery_id),
    slotDay: text(row.slot_day),
    slotPart: text(row.slot_part),
    aiTier: text(row.ai_package_id),
    aiRationale: text(row.ai_rationale),
    recommendedTier: (row.recommended_package_id as string | null) ?? null,
    tier: (row.package_id as string | null) ?? null,
    basePrice: num(row.base_price),
    seatFee: num(row.seat_fee),
    deliveryFee: num(row.delivery_fee),
    startingPrice: num(row.starting_total),
    addOns: addOns
      .map((a) => ({ id: text(a.add_on_id), price: Number(a.price_at_apply) }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    consultantNotes: text(noteRow?.notes),
  };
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

const LIST_COLUMNS =
  "id, request_type, created_at, status, contact_name, contact_email, company_name, team, headcount, package_id, starting_total";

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
  const supabase = useMemo(() => createClient(), []);
  const key = `${filter}:${page}`;
  const [result, setResult] = useState<{
    key: string;
    state: Exclude<LoadState, "loading"> | "out-of-range";
    requests: QuoteRequest[];
    total: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const from = (page - 1) * PAGE_SIZE;
    let query = supabase
      .from("requests")
      .select(LIST_COLUMNS, { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (filter !== "all") query = query.eq("status", filter);

    query.then(({ data, count, error }) => {
      if (cancelled) return;
      if (error?.code === "PGRST103") {
        // Asked for a page past the last one (for example from an old link).
        setResult({ key, state: "out-of-range", requests: [], total: 0 });
      } else if (error || !data) {
        console.error(error);
        setResult({ key, state: "error", requests: [], total: 0 });
      } else {
        setResult({
          key,
          state: "ready",
          requests: data.map((row) => toRequest(row as Row)),
          total: count ?? data.length,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, filter, page, key]);

  const current = result?.key === key ? result : null;
  return {
    state: (current?.state ?? "loading") as LoadState | "out-of-range",
    requests: current?.requests ?? [],
    total: current?.total ?? 0,
  };
}

/** How many requests each status has (and all together). Null until loaded, or if it can't be. */
export function useStatusCounts(): StatusCounts | null {
  const supabase = useMemo(() => createClient(), []);
  const [counts, setCounts] = useState<StatusCounts | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      STATUSES.map((status) =>
        supabase
          .from("requests")
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    ).then((results) => {
      if (cancelled) return;
      if (results.some((r) => r.error || r.count === null)) {
        console.error(results.find((r) => r.error)?.error);
        return;
      }
      const next = { all: 0 } as StatusCounts;
      STATUSES.forEach((status, i) => {
        next[status] = results[i].count ?? 0;
        next.all += next[status];
      });
      setCounts(next);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return counts;
}

export interface PainCount {
  id: string;
  label: string;
  count: number;
}

/** The most common pains across all requests, most common first. */
export function useTopPains(limit = 5): { state: LoadState; pains: PainCount[] } {
  const supabase = useMemo(() => createClient(), []);
  const [result, setResult] = useState<{ state: "error" | "ready"; pains: PainCount[] } | null>(null);

  useEffect(() => {
    let cancelled = false;

    // The database hands back up to 1000 rows at a time, so read every page, then count.
    async function load() {
      const tally = new Map<string, PainCount>();
      const CHUNK = 1000;
      for (let from = 0; ; from += CHUNK) {
        const { data, error } = await supabase
          .from("request_pains")
          .select("request_id, pain_id, pains(label)")
          .order("request_id")
          .order("pain_id")
          .range(from, from + CHUNK - 1);
        if (error || !data) throw error;
        for (const row of data as unknown as { pain_id: string; pains: { label: string } | null }[]) {
          const entry = tally.get(row.pain_id) ?? {
            id: row.pain_id,
            label: row.pains?.label ?? row.pain_id,
            count: 0,
          };
          entry.count += 1;
          tally.set(row.pain_id, entry);
        }
        if (data.length < CHUNK) break;
      }
      // Ties keep a steady order (by name) so the card doesn't shuffle between visits.
      return [...tally.values()]
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, limit);
    }

    load().then(
      (pains) => {
        if (!cancelled) setResult({ state: "ready", pains });
      },
      (error) => {
        console.error(error);
        if (!cancelled) setResult({ state: "error", pains: [] });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [supabase, limit]);

  return { state: result?.state ?? "loading", pains: result?.pains ?? [] };
}

// ---- One request ---------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One request with its pains, applied add-ons and consultant notes, plus the ways to change them. */
export function useRequestDetail(id: string) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<LoadState | "not-found">("loading");
  const [request, setRequest] = useState<QuoteRequest | null>(null);
  const [saveError, setSaveError] = useState(false);
  const validId = UUID.test(id);

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    supabase
      .from("requests")
      .select("*, request_pains(pain_id), applied_add_ons(add_on_id, price_at_apply), consultant_notes(notes)")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error(error);
          setState("error");
        } else if (!data) {
          setState("not-found");
        } else {
          setRequest(toRequest(data as Row));
          setState("ready");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, id, validId]);

  const patch = useCallback((change: Partial<QuoteRequest>) => {
    setRequest((r) => (r ? { ...r, ...change } : r));
  }, []);

  const setStatusValue = useCallback(
    async (status: RequestStatus) => {
      setSaveError(false);
      const { error } = await supabase.from("requests").update({ status }).eq("id", id);
      if (error) {
        console.error(error);
        setSaveError(true);
        return;
      }
      patch({ status });
    },
    [supabase, id, patch],
  );

  /** Apply or remove an add-on. The database fills in the price when it is applied. */
  const toggleAddOn = useCallback(
    async (addOnId: string, apply: boolean) => {
      setSaveError(false);
      if (apply) {
        const { data, error } = await supabase
          .from("applied_add_ons")
          .insert({ request_id: id, add_on_id: addOnId })
          .select("add_on_id, price_at_apply")
          .single();
        if (error || !data) {
          console.error(error);
          setSaveError(true);
          return;
        }
        setRequest((r) =>
          r
            ? {
                ...r,
                addOns: [
                  ...r.addOns.filter((a) => a.id !== addOnId),
                  { id: addOnId, price: Number(data.price_at_apply) },
                ].sort((a, b) => a.id.localeCompare(b.id)),
              }
            : r,
        );
      } else {
        const { error } = await supabase
          .from("applied_add_ons")
          .delete()
          .eq("request_id", id)
          .eq("add_on_id", addOnId);
        if (error) {
          console.error(error);
          setSaveError(true);
          return;
        }
        setRequest((r) => (r ? { ...r, addOns: r.addOns.filter((a) => a.id !== addOnId) } : r));
      }
    },
    [supabase, id],
  );

  /** Returns true when the notes were saved. */
  const saveNotes = useCallback(
    async (notes: string) => {
      const { error } = await supabase
        .from("consultant_notes")
        .upsert({ request_id: id, notes }, { onConflict: "request_id" });
      if (error) {
        console.error(error);
        return false;
      }
      return true;
    },
    [supabase, id],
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
