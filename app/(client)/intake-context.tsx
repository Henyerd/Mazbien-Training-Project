"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { TIERS, type Tier } from "@/lib/blueprint-data";
import { recommend } from "@/lib/blueprint-logic";

// The client's answers across the intake steps. Kept in sessionStorage so a
// refresh doesn't wipe them. Every storage access is wrapped in try/catch, and
// an in-memory copy keeps the app working if storage is blocked.

export interface Intake {
  team: string;
  headcount: string; // kept as text so the input can be edited freely
  company: string;
  goals: string[];
  notes: string;
  aiUse: string;
  delivery: string; // a DeliveryOption id, or "" until chosen
  tier: string; // the package picked on /recommendation, or "" to use the recommended one
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  expertMessage: string; // the short message on /expert
  requestId: string; // id of the request saved when the client reserved or asked for a call
}

export const EMPTY_INTAKE: Intake = {
  team: "",
  headcount: "",
  company: "",
  goals: [],
  notes: "",
  aiUse: "",
  delivery: "",
  tier: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  expertMessage: "",
  requestId: "",
};

type Patch = Partial<Intake> | ((prev: Intake) => Partial<Intake>);

const STORAGE_KEY = "mazbien-blueprint-intake";

let memory: string | null = null; // null = not read from storage yet
const listeners = new Set<() => void>();

function readStorage(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeStorage(value: string) {
  try {
    if (value) sessionStorage.setItem(STORAGE_KEY, value);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked or full: the in-memory copy still works for this visit.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): string {
  if (memory === null) memory = readStorage();
  return memory;
}

// On the server (and the first client render) there is no storage, so answers
// are "not ready" until the browser's copy has been read.
function getServerSnapshot(): string | null {
  return null;
}

function parse(raw: string | null): Intake {
  if (!raw) return EMPTY_INTAKE;
  try {
    const data = JSON.parse(raw);
    return {
      ...EMPTY_INTAKE,
      ...data,
      goals: Array.isArray(data.goals)
        ? data.goals.filter((g: unknown) => typeof g === "string")
        : [],
    };
  } catch {
    return EMPTY_INTAKE;
  }
}

function setRaw(value: string) {
  memory = value;
  writeStorage(value);
  listeners.forEach((l) => l());
}

function update(patch: Patch) {
  const prev = parse(getSnapshot());
  const next = { ...prev, ...(typeof patch === "function" ? patch(prev) : patch) };
  setRaw(JSON.stringify(next));
}

function reset() {
  setRaw("");
}

interface IntakeContextValue {
  /** False until the browser's saved answers have been read. */
  ready: boolean;
  intake: Intake;
  update: (patch: Patch) => void;
  reset: () => void;
}

const IntakeContext = createContext<IntakeContextValue | null>(null);

export function IntakeProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore<string | null>(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo(
    () => ({ ready: raw !== null, intake: parse(raw), update, reset }),
    [raw],
  );
  return <IntakeContext.Provider value={value}>{children}</IntakeContext.Provider>;
}

export function useIntake(): IntakeContextValue {
  const ctx = useContext(IntakeContext);
  if (!ctx) throw new Error("useIntake must be used inside IntakeProvider");
  return ctx;
}

/** A whole number of 1 or more, or null if the text isn't one. */
export function parseHeadcount(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const n = Number(text);
  return n >= 1 ? n : null;
}

// Each page needs the answers from the steps before it.
export type IntakeStage = "goals" | "details" | "recommendation";

function meetsStage(intake: Intake, stage: IntakeStage): boolean {
  const teamDone = intake.team !== "" && parseHeadcount(intake.headcount) !== null;
  const goalsDone = intake.goals.length > 0;
  const detailsDone = intake.aiUse !== "" && intake.delivery !== "";
  if (stage === "goals") return teamDone;
  if (stage === "details") return teamDone && goalsDone;
  return teamDone && goalsDone && detailsDone;
}

/** True when every intake step has been answered. */
export function hasCompleteIntake(intake: Intake): boolean {
  return meetsStage(intake, "recommendation");
}

/** The package the client picked, or the recommended one if they haven't picked. Null if none fits. */
export function getSelectedTier(intake: Intake): Tier | null {
  return TIERS.find((t) => t.id === intake.tier) ?? recommend(intake.goals).tier;
}

/**
 * Sends the visitor back to /assess/team if earlier answers are missing (for
 * example a direct link or a cleared session). Returns true when the page can
 * be shown; render nothing until then.
 */
export function useIntakeGuard(stage: IntakeStage): boolean {
  const { ready, intake } = useIntake();
  const router = useRouter();
  const ok = ready && meetsStage(intake, stage);

  useEffect(() => {
    if (ready && !ok) router.replace("/assess/team");
  }, [ready, ok, router]);

  return ok;
}
