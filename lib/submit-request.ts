// Sends a client's request to POST /api/requests, which passes it to the
// database's submit_request() function. That function re-checks every answer
// and works out the prices itself, so the browser never decides what a request costs.

import { currentAiProposal, type Intake } from "@/app/(client)/intake-context";
import { IN_PERSON_DELIVERY_ID, type Tier } from "./blueprint-data";

export interface SubmittedRequest {
  id: string;
  /** The package the request was quoted (not set for custom-plan requests). */
  packageId: string | null;
  /** The training date that was saved, if the client picked one and it was still free. */
  slotDay: string | null;
  slotPart: string | null;
}

/** "reserved" and "call" come from the summary page, "expert" from the /expert page. */
export type SubmitType = "reserved" | "call" | "expert";

function contact(intake: Intake) {
  return {
    contact_name: intake.contactName.trim(),
    contact_email: intake.contactEmail.trim(),
    contact_phone: intake.contactPhone.trim(),
    company_name: intake.company.trim(),
  };
}

function aiFields(intake: Intake) {
  const ai = currentAiProposal(intake);
  return ai ? { ai_package_id: ai.tier, ai_rationale: ai.rationale } : {};
}

export function buildPayload(intake: Intake, tier: Tier | null, type: SubmitType) {
  if (type === "expert") {
    // A custom-plan request has no package or price, whatever the client answered earlier.
    return { request_type: "expert", ...contact(intake), message: intake.expertMessage.trim() };
  }
  return {
    request_type: type,
    ...contact(intake),
    team: intake.team,
    headcount: Number(intake.headcount),
    ai_comfort: intake.aiUse,
    hands_on_package_id: intake.handsOn,
    pain_ids: intake.pains,
    pain_other_text: intake.pains.includes("other") ? intake.painOther.trim() : "",
    blockers: intake.blockers,
    blocker_other_text: intake.blockers.includes("other") ? intake.blockerOther.trim() : "",
    success_text: intake.success.trim(),
    tried_text: intake.tried.trim(),
    delivery_id: intake.delivery,
    package_id: tier?.id ?? "",
    // The AI's proposal, if there is a current one. The database keeps it only if it matches one the
    // site stored for this person, and it never affects the price.
    ...aiFields(intake),
    // The database re-checks the date and saves the request without it if it can't be kept.
    ...(intake.delivery === IN_PERSON_DELIVERY_ID && intake.slotDay !== ""
      ? { slot_day: intake.slotDay, slot_part: intake.slotPart }
      : {}),
  };
}

export async function submitRequest(
  intake: Intake,
  tier: Tier | null,
  type: SubmitType,
): Promise<SubmittedRequest> {
  const res = await fetch("/api/requests", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(buildPayload(intake, tier, type)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : `Request failed: ${res.status}`);
  const slotSaved = data.slot_saved === true;
  return {
    id: data.id as string,
    packageId: (data.package_id as string | undefined) ?? null,
    slotDay: slotSaved ? (data.slot_day as string) : null,
    slotPart: slotSaved ? (data.slot_part as string) : null,
  };
}
