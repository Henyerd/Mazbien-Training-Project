"use client";

import { useBlueprint } from "@/components/BlueprintProvider";
import PriceBreakdown from "@/components/PriceBreakdown";
import { parseHeadcount, useIntake } from "../intake-context";

/** The package and starting price from the request that was just sent, if it had a package. */
export default function ConfirmationDetails({ type }: { type: "reserved" | "call" }) {
  const { intake } = useIntake();
  const { getTier } = useBlueprint();

  // Only a request sent in this visit, and only if it had a package.
  const tier = intake.sentPackageId ? getTier(intake.sentPackageId) : null;
  if (!intake.requestId || !tier || intake.requestType !== type) return null;

  return (
    <div className="mt-8">
      <PriceBreakdown
        tier={tier}
        deliveryId={intake.delivery}
        headcount={parseHeadcount(intake.headcount) ?? 1}
      />
    </div>
  );
}
