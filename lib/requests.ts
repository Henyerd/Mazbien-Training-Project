// What a client request looks like once it has been sent, plus helpers to
// price and display it. Used by the client flow (to save) and the admin side (to read).

import type { Intake } from "@/app/(client)/intake-context";
import {
  COPY,
  DELIVERY_OPTIONS,
  BLOCKERS,
  HANDS_ON_OPTIONS,
  INCLUDED_HEADCOUNT,
  PAINS,
  type Tier,
  type TierId,
} from "./blueprint-data";
import { availableAddOns, calculatePrice, getTier } from "./blueprint-logic";

export const STATUSES = ["New", "Contacted", "Confirmed", "Lost"] as const;
export type RequestStatus = (typeof STATUSES)[number];

export interface QuoteRequest {
  id: string;
  type: "reserved" | "call";
  /** Where it was sent from: the summary page, or the "custom plan" expert page. */
  source: "summary" | "expert";
  createdAt: string; // ISO date
  status: RequestStatus;
  // Contact
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  expertMessage: string;
  // Intake answers
  company: string;
  team: string;
  headcount: number | null;
  pains: string[]; // PAINS ids
  painOther: string;
  blockers: string[]; // BLOCKERS ids
  blockerOther: string;
  handsOn: string; // a TierId, or "" if never chosen
  aiUse: string;
  success: string;
  tried: string;
  delivery: string; // a DeliveryOption id, or "" if never chosen
  // The package and the starting price the client saw (before any add-ons)
  tier: TierId | null;
  startingPrice: number | null;
  // Set by the consultant on the admin side
  addOns: string[]; // ADD_ONS ids
  consultantNotes: string;
}

function newId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `req-${Date.now().toString(36)}-${random}`;
}

/** Snapshot the client's answers into a new request with status "New". */
export function createRequest(
  intake: Intake,
  tier: Tier | null,
  type: QuoteRequest["type"],
  source: QuoteRequest["source"],
): QuoteRequest {
  const headcount = /^\d+$/.test(intake.headcount.trim()) ? Number(intake.headcount) : null;
  return {
    id: newId(),
    type,
    source,
    createdAt: new Date().toISOString(),
    status: "New",
    contactName: intake.contactName.trim(),
    contactEmail: intake.contactEmail.trim(),
    contactPhone: intake.contactPhone.trim(),
    expertMessage: source === "expert" ? intake.expertMessage.trim() : "",
    company: intake.company.trim(),
    team: intake.team,
    headcount,
    pains: intake.pains,
    painOther: intake.pains.includes("other") ? intake.painOther.trim() : "",
    blockers: intake.blockers,
    blockerOther: intake.blockers.includes("other") ? intake.blockerOther.trim() : "",
    handsOn: intake.handsOn,
    aiUse: intake.aiUse,
    success: intake.success.trim(),
    tried: intake.tried.trim(),
    delivery: intake.delivery,
    tier: tier?.id ?? null,
    startingPrice:
      tier && intake.delivery
        ? calculatePrice(tier.id, intake.delivery, headcount ?? 1).total
        : null,
    addOns: [],
    consultantNotes: "",
  };
}

/** Starting price for a tier and delivery option (no add-ons). */
export function priceFor(tier: TierId, delivery: string, headcount: number): number {
  return calculatePrice(tier, delivery, headcount).total;
}

export interface Quote {
  tier: Tier;
  base: number;
  deliveryLabel: string;
  delivery: number;
  addOns: { id: string; label: string; price: number }[];
  total: number;
  headcountNote: string | null;
}

/** The consultant's quote: package, delivery, and any add-ons applied. Null for custom-plan requests. */
export function getQuote(request: QuoteRequest): Quote | null {
  if (!request.tier) return null;
  const tier = getTier(request.tier);
  const delivery = DELIVERY_OPTIONS.find((d) => d.id === request.delivery);
  const addOns = availableAddOns(tier.id).filter((a) => request.addOns.includes(a.id));
  const deliveryFee = delivery?.fee ?? 0;
  return {
    tier,
    base: tier.basePrice,
    deliveryLabel: delivery?.label ?? "Not chosen",
    delivery: deliveryFee,
    addOns,
    total: tier.basePrice + deliveryFee + addOns.reduce((sum, a) => sum + a.price, 0),
    headcountNote:
      request.headcount !== null && request.headcount > INCLUDED_HEADCOUNT
        ? COPY.headcountNote
        : null,
  };
}

export function painLabels(painIds: string[]): string[] {
  return PAINS.filter((p) => painIds.includes(p.id)).map((p) => p.label);
}

export function blockerLabels(blockerIds: string[]): string[] {
  return BLOCKERS.filter((b) => blockerIds.includes(b.id)).map((b) => b.label);
}

export function handsOnLabel(id: string): string {
  return HANDS_ON_OPTIONS.find((o) => o.id === id)?.label ?? "Not given";
}

export function deliveryLabel(id: string): string {
  return DELIVERY_OPTIONS.find((d) => d.id === id)?.label ?? "Not chosen";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function requestTitle(request: QuoteRequest): string {
  return request.company || request.contactName || "Unnamed request";
}

export function requestTypeLabel(request: QuoteRequest): string {
  if (request.source === "expert") return "Custom plan request";
  return request.type === "reserved" ? "Reserved" : "Call request";
}
