"use client";

import { useBlueprint } from "@/components/BlueprintProvider";
import PriceBreakdown from "@/components/PriceBreakdown";
import { useRequest } from "@/lib/request-store";
import { useIntake } from "../intake-context";

/** The package and starting price from the request that was just sent, if it had a package. */
export default function ConfirmationDetails({ type }: { type: "reserved" | "call" }) {
  const { intake } = useIntake();
  const { getTier } = useBlueprint();
  const { request } = useRequest(intake.requestId);

  const tier = request?.tier ? getTier(request.tier) : null;
  if (!request || !tier || request.type !== type) return null;

  return (
    <div className="mt-8">
      <PriceBreakdown
        tier={tier}
        deliveryId={request.delivery}
        headcount={request.headcount ?? 1}
      />
    </div>
  );
}
