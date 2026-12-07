// Turns a requests row from the database (with its pains, add-ons and notes
// attached) into the QuoteRequest shape the pages use. Used on the server by
// the API routes; has no browser or server-only imports, so both sides can use it.

import type { QuoteRequest, RequestStatus, RequestType } from "./requests";

export type Row = Record<string, unknown>;

const text = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** Turns a requests row (with its pains, add-ons and notes attached) into a QuoteRequest. */
export function toRequest(row: Row): QuoteRequest {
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
