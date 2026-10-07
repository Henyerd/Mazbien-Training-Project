"use client";

import PriceBreakdown from "@/components/PriceBreakdown";
import { getTier } from "@/lib/blueprint-logic";
import { useRequest } from "@/lib/request-store";
import { useIntake } from "../intake-context";

/** The package and starting price from the request that was just sent, if it had a package. */
export default function ConfirmationDetails({ type }: { type: "reserved" | "call" }) {
  const { intake } = useIntake();
  const { request } = useRequest(intake.requestId);

  if (!request || !request.tier || request.type !== type) return null;

  return (
    <div className="mt-8">
      <PriceBreakdown
        tier={getTier(request.tier)}
        deliveryId={request.delivery}
        headcount={request.headcount ?? 1}
      />
    </div>
  );
}
