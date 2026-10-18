// Requests sent from the client side, kept in this browser's localStorage so
// they show up on the admin side. Temporary until Supabase is connected.
// Every storage access is wrapped in try/catch; an in-memory copy keeps things
// working within a visit if storage is blocked.

import { useMemo, useSyncExternalStore } from "react";
import { SAMPLE_REQUESTS } from "./sample-requests";
import type { QuoteRequest } from "./requests";

type Editable = Pick<QuoteRequest, "status" | "addOns" | "consultantNotes">;

interface StoreData {
  requests: QuoteRequest[]; // newest first
  sampleEdits: Record<string, Partial<Editable>>; // changes made to the sample requests
}

const EMPTY: StoreData = { requests: [], sampleEdits: {} };
const STORAGE_KEY = "mazbien-blueprint-requests";

let memory: string | null = null; // null = not read from storage yet
const listeners = new Set<() => void>();

function readStorage(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeStorage(value: string) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked or full: the in-memory copy still works for this visit.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Pick up changes made in another tab of the same browser.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      memory = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): string {
  if (memory === null) memory = readStorage();
  return memory;
}

function getServerSnapshot(): string | null {
  return null;
}

function parse(raw: string | null): StoreData {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw);
    return {
      requests: Array.isArray(data.requests)
        ? data.requests.filter(
            // Skip requests saved by an older version, which had goals instead of pains.
            (r: unknown) =>
              r && typeof (r as QuoteRequest).id === "string" && Array.isArray((r as QuoteRequest).pains),
          )
        : [],
      sampleEdits:
        data.sampleEdits && typeof data.sampleEdits === "object" ? data.sampleEdits : {},
    };
  } catch {
    return EMPTY;
  }
}

function commit(next: StoreData) {
  const empty = next.requests.length === 0 && Object.keys(next.sampleEdits).length === 0;
  memory = empty ? "" : JSON.stringify(next);
  writeStorage(memory);
  listeners.forEach((l) => l());
}

/** Save a new request from the client side. Returns its id. */
export function saveRequest(request: QuoteRequest): string {
  const data = parse(getSnapshot());
  commit({ ...data, requests: [request, ...data.requests] });
  return request.id;
}

/** Change a request's status, add-ons or consultant notes. Works for saved and sample requests. */
export function updateRequest(id: string, patch: Partial<Editable>) {
  const data = parse(getSnapshot());
  if (data.requests.some((r) => r.id === id)) {
    commit({
      ...data,
      requests: data.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  } else if (SAMPLE_REQUESTS.some((r) => r.id === id)) {
    commit({
      ...data,
      sampleEdits: { ...data.sampleEdits, [id]: { ...data.sampleEdits[id], ...patch } },
    });
  }
}

/** Remove saved requests (and edits to samples). The sample requests themselves stay. */
export function clearDemoRequests() {
  commit(EMPTY);
}

function useStoreData() {
  const raw = useSyncExternalStore<string | null>(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => ({ ready: raw !== null, data: parse(raw) }), [raw]);
}

/** Saved requests first (newest on top), then the sample requests with any edits applied. */
export function useAllRequests() {
  const { ready, data } = useStoreData();
  return useMemo(() => {
    const samples = SAMPLE_REQUESTS.map((r) => ({ ...r, ...data.sampleEdits[r.id] }));
    return { ready, saved: data.requests, all: [...data.requests, ...samples] };
  }, [ready, data]);
}

export function useRequest(id: string | null | undefined) {
  const { ready, all } = useAllRequests();
  return { ready, request: all.find((r) => r.id === id) ?? null };
}
