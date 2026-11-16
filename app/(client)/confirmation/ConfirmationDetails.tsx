"use client";

import { useBlueprint } from "@/components/BlueprintProvider";
import PriceBreakdown from "@/components/PriceBreakdown";
import { slotLabel } from "@/lib/availability";
import { IN_PERSON_DELIVERY_ID } from "@/lib/blueprint-data";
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
      {intake.delivery === IN_PERSON_DELIVERY_ID && (
        <section aria-labelledby="date-heading" className="mt-6 rounded-2xl bg-white p-6 shadow-card">
          <h2 id="date-heading" className="text-xl font-bold text-ink">
            Training date
          </h2>
          {intake.sentSlotDay ? (
            <>
              <p className="mt-2 text-lg font-bold text-ink">
                {slotLabel(intake.sentSlotDay, intake.sentSlotPart)}
              </p>
              <p className="mt-1 text-stone">A consultant will confirm this date with you.</p>
            </>
          ) : (
            <p className="mt-2 text-ink">
              {intake.slotDay
                ? "That date was just taken by someone else. A consultant will confirm a date with you."
                : "A consultant will confirm your date."}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
