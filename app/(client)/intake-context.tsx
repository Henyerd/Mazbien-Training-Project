"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { aiKey, buildAiInputs } from "@/lib/ai-inputs";
import type { Tier } from "@/lib/blueprint-data";
import type { Blueprint } from "@/lib/blueprint-logic";

// The client's answers across the intake steps. Kept in sessionStorage so a
// refresh doesn't wipe them. Every storage access is wrapped in try/catch, and
// an in-memory copy keeps the app working if storage is blocked.

export interface Intake {
  team: string;
  headcount: string; // kept as text so the input can be edited freely
  company: string;
  pains: string[]; // up to 3 PAINS ids
  painOther: string; // required when the "Something else" pain is picked
  blockers: string[]; // BLOCKERS ids, context for the consultant
  blockerOther: string; // required when the "Something else" blocker is picked
  handsOn: string; // a TierId, or "" until chosen
  aiUse: string;
  success: string; // what success looks like in 3 months
  tried: string; // anything tried that didn't work
  delivery: string; // a DeliveryOption id, or "" until chosen
  slotDay: string; // the in-person training date picked ("YYYY-MM-DD"), or ""
  slotPart: string; // "morning" or "afternoon", with slotDay
  tier: string; // the package picked on /recommendation, or "" to use the recommended one
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  expertMessage: string; // the short message on /expert
  requestId: string; // id of the request saved when the client reserved or asked for a call
  requestType: string; // "reserved", "call" or "expert", once that request has been sent
  sentPackageId: string; // the package that request was quoted, or "" for a custom plan
  sentSlotDay: string; // the training date that was actually saved on that request, or "" if none was
  sentSlotPart: string;
  aiKey: string; // which answers the AI recommendation below was made for ("" = none asked yet)
  aiTier: string; // the package the AI proposed, or "" if it had nothing usable
  aiRationale: string; // its short explanation, as the client saw it
}

export const EMPTY_INTAKE: Intake = {
  team: "",
  headcount: "",
  company: "",
  pains: [],
  painOther: "",
  blockers: [],
  blockerOther: "",
  handsOn: "",
  aiUse: "",
  success: "",
  tried: "",
  delivery: "",
  slotDay: "",
  slotPart: "",
  tier: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  expertMessage: "",
  requestId: "",
  requestType: "",
  sentPackageId: "",
  sentSlotDay: "",
  sentSlotPart: "",
  aiKey: "",
  aiTier: "",
  aiRationale: "",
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
    // Keep only known fields, so answers saved by an older version don't leak in.
    const known = Object.fromEntries(
      Object.keys(EMPTY_INTAKE)
        .filter((key) => key in data)
        .map((key) => [key, data[key]]),
    );
    const strings = (value: unknown) =>
      Array.isArray(value) ? value.filter((v: unknown) => typeof v === "string") : [];
    return {
      ...EMPTY_INTAKE,
      ...known,
      pains: strings(data.pains),
      blockers: strings(data.blockers),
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
export type IntakeStage = "pains" | "goals" | "recommendation";

function teamDone(intake: Intake): boolean {
  return intake.team !== "" && parseHeadcount(intake.headcount) !== null;
}

/** At least one pain, plus a description for each "Something else" that is ticked. */
export function painsDone(intake: Intake): boolean {
  if (intake.pains.length === 0) return false;
  if (intake.pains.includes("other") && intake.painOther.trim() === "") return false;
  return !intake.blockers.includes("other") || intake.blockerOther.trim() !== "";
}

function goalsDone(intake: Intake): boolean {
  return intake.handsOn !== "" && intake.aiUse !== "" && intake.delivery !== "";
}

function meetsStage(intake: Intake, stage: IntakeStage): boolean {
  if (stage === "pains") return teamDone(intake);
  if (stage === "goals") return teamDone(intake) && painsDone(intake);
  return teamDone(intake) && painsDone(intake) && goalsDone(intake);
}

/** True when every intake step has been answered. */
export function hasCompleteIntake(intake: Intake): boolean {
  return meetsStage(intake, "recommendation");
}

/**
 * The AI's proposal for the answers as they are now, or null. A proposal made for
 * different answers (the client went back and changed something) no longer counts.
 */
export function currentAiProposal(intake: Intake): { tier: string; rationale: string } | null {
  if (!intake.aiTier || !intake.aiRationale) return null;
  return intake.aiKey === aiKey(buildAiInputs(intake))
    ? { tier: intake.aiTier, rationale: intake.aiRationale }
    : null;
}

/**
 * The package the client picked, or else the recommended one: the AI's when there
 * is a current one, otherwise the rules-based one. Null if none fits. The price
 * is always worked out from whichever package this is, never from the AI.
 */
export function getSelectedTier(blueprint: Blueprint, intake: Intake): Tier | null {
  const ai = currentAiProposal(intake);
  return (
    blueprint.getTier(intake.tier) ??
    (ai ? blueprint.getTier(ai.tier) : null) ??
    blueprint.recommend(intake.pains, intake.handsOn).tier
  );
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
