// What a saved client request looks like on the admin side, plus helpers to
// show it. Requests live in the database (see lib/submit-request.ts to send
// one and lib/admin-requests.ts to read and update them).

import { BLOCKERS, HANDS_ON_OPTIONS, IN_PERSON_DELIVERY_ID, type TierId } from "./blueprint-data";
import type { Blueprint } from "./blueprint-logic";

export const STATUSES = ["new", "contacted", "confirmed", "lost"] as const;
export type RequestStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  contacted: "Contacted",
  confirmed: "Confirmed",
  lost: "Lost",
};

export type RequestType = "reserved" | "call" | "expert";

export interface AppliedAddOn {
  id: string;
  /** The add-on's price when the consultant applied it. */
  price: number;
}

export interface QuoteRequest {
  id: string;
  type: RequestType;
  createdAt: string; // ISO date
  status: RequestStatus;
  // Contact
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  /** The message on the /expert page. */
  message: string;
  // Intake answers (empty for expert requests)
  company: string;
  team: string;
  headcount: number | null;
  pains: string[]; // pain ids
  painOther: string;
  blockers: string[]; // blocker ids
  blockerOther: string;
  handsOn: string; // a package id, or "" if never chosen
  aiUse: string;
  success: string;
  tried: string;
  delivery: string; // a delivery option id, or "" if never chosen
  /** The in-person training date the client picked ("YYYY-MM-DD") and its part of day, or "" if none. */
  slotDay: string;
  slotPart: string;
  /** The package the AI proposed and its explanation, as the client saw them. "" if none. */
  aiTier: string;
  aiRationale: string;
  // The quote at the moment the request was sent. Later price changes never touch it.
  recommendedTier: TierId | null;
  tier: TierId | null;
  basePrice: number | null;
  /** What the people above the package's included seats cost. */
  seatFee: number | null;
  deliveryFee: number | null;
  startingPrice: number | null;
  // Set by the consultant on the admin side
  addOns: AppliedAddOn[];
  consultantNotes: string;
}

export interface Quote {
  /** The package name, or its id if the package has since been switched off. */
  tierName: string;
  base: number;
  /** The extra-people charge as quoted (0 when the team fit the package). */
  seatFee: number;
  deliveryLabel: string;
  delivery: number;
  /** In-person travel is priced by a consultant once they know where the client is. */
  deliveryQuotedSeparately: boolean;
  addOns: { id: string; label: string; price: number }[];
  total: number;
}

/**
 * The consultant's quote: the package and delivery fee as quoted, plus any
 * add-ons applied. Null for custom-plan (expert) requests, which have no package.
 */
export function getQuote(blueprint: Blueprint, request: QuoteRequest): Quote | null {
  if (
    !request.tier ||
    request.basePrice === null ||
    request.seatFee === null ||
    request.deliveryFee === null
  ) {
    return null;
  }
  const addOns = request.addOns.map((a) => ({
    id: a.id,
    label: blueprint.catalog.addOns.find((x) => x.id === a.id)?.label ?? a.id,
    price: a.price,
  }));
  return {
    tierName: blueprint.getTier(request.tier)?.name ?? request.tier,
    base: request.basePrice,
    seatFee: request.seatFee,
    deliveryLabel: request.delivery ? blueprint.deliveryLabel(request.delivery) : "Not chosen",
    delivery: request.deliveryFee,
    deliveryQuotedSeparately: request.delivery === IN_PERSON_DELIVERY_ID,
    addOns,
    total:
      request.basePrice +
      request.seatFee +
      request.deliveryFee +
      addOns.reduce((sum, a) => sum + a.price, 0),
  };
}

/** Labels for the selected ids, in the order picked. An id with no label (since switched off) shows as itself. */
export function painLabels(blueprint: Blueprint, painIds: string[]): string[] {
  return painIds.map((id) => blueprint.catalog.pains.find((p) => p.id === id)?.label ?? id);
}

export function blockerLabels(blockerIds: string[]): string[] {
  return blockerIds.map((id) => BLOCKERS.find((b) => b.id === id)?.label ?? id);
}

export function handsOnLabel(id: string): string {
  return HANDS_ON_OPTIONS.find((o) => o.id === id)?.label ?? "Not given";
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
  if (request.type === "expert") return "Custom plan request";
  return request.type === "reserved" ? "Reserved" : "Call request";
}
