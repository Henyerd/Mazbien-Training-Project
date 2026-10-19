// Sends a client's request to the database through the submit_request()
// function. The function re-checks every answer and works out the prices
// itself, so the browser never decides what a request costs.

import type { Intake } from "@/app/(client)/intake-context";
import { createClient } from "@/utils/supabase/client";
import type { Tier } from "./blueprint-data";

export interface SubmittedRequest {
  id: string;
  /** The package the request was quoted (not set for custom-plan requests). */
  packageId: string | null;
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
  };
}

export async function submitRequest(
  intake: Intake,
  tier: Tier | null,
  type: SubmitType,
): Promise<SubmittedRequest> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("submit_request", {
    payload: buildPayload(intake, tier, type),
  });
  if (error) throw new Error(error.message);
  return { id: data.id as string, packageId: (data.package_id as string | undefined) ?? null };
}
