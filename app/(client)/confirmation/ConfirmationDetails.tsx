"use client";

import PriceBreakdown from "@/components/PriceBreakdown";
import { parseHeadcount, getSelectedTier, hasCompleteIntake, useIntake } from "../intake-context";

/** The package and starting price, shown only when the client went through every step. */
export default function ConfirmationDetails() {
  const { ready, intake } = useIntake();
  const tier = getSelectedTier(intake);

  if (!ready || !tier || !hasCompleteIntake(intake)) return null;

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
