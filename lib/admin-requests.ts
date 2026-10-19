"use client";

// Reads and updates requests in the database for the admin pages. Everything
// here runs as the signed-in user, so the database's security rules decide
// what comes back: only admins can read all requests or change anything.

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { QuoteRequest, RequestStatus, RequestType } from "./requests";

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
    recommendedTier: (row.recommended_package_id as string | null) ?? null,
    tier: (row.package_id as string | null) ?? null,
    basePrice: num(row.base_price),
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
  const supabase = useMemo(() => createClient(), []);
  const [status, setStatus] = useState<AdminStatus>("loading");

  useEffect(() => {
    let cancelled = false;

    async function check() {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!data.user) {
        setStatus("signed-out");
        return;
      }
      // Only admins can read the admins table, so a row means "admin".
      const { data: row } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();
      if (!cancelled) setStatus(row ? "admin" : "not-admin");
    }

    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      check();
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  return status;
}

// ---- The list ------------------------------------------------------------

const LIST_COLUMNS =
  "id, request_type, created_at, status, contact_name, contact_email, company_name, team, headcount, package_id, starting_total";

export type LoadState = "loading" | "error" | "ready";

/** All requests, newest first. Only the columns the list needs. */
export function useRequestList() {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<LoadState>("loading");
  const [requests, setRequests] = useState<QuoteRequest[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("requests")
      .select(LIST_COLUMNS)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) {
          console.error(error);
          setState("error");
          return;
        }
        setRequests(data.map((row) => toRequest(row as Row)));
        setState("ready");
      });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return { state, requests };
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
