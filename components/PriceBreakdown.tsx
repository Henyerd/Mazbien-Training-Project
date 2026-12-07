"use client";

import { CURRENCY, IN_PERSON_DELIVERY_ID, type Tier } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { useBlueprint } from "./BlueprintProvider";

export default function PriceBreakdown({
  tier,
  deliveryId,
  headcount,
}: {
  tier: Tier;
  deliveryId: string;
  headcount: number;
}) {
  const { calculatePrice, catalog } = useBlueprint();
  const price = calculatePrice(tier.id, deliveryId, headcount);
  const delivery = catalog.deliveryOptions.find((d) => d.id === deliveryId);
  // Travel depends on where the client is, so a consultant prices it rather than the site.
  const inPerson = deliveryId === IN_PERSON_DELIVERY_ID;

  return (
    <section
      aria-labelledby="price-heading"
      className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
    >
      <h2 id="price-heading" className="text-xl font-bold text-ink">
        Your starting price
      </h2>

      {/* Announced to screen readers when the selected package changes. */}
      <div aria-live="polite">
        <dl className="mt-4 space-y-3">
          <div className="flex justify-between gap-4">
            <dt className="text-ink">{tier.name} package</dt>
            <dd className="font-bold text-ink">{formatPrice(price.base)}</dd>
          </div>
          {price.extraSeats > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink">
                Extra {price.extraSeats === 1 ? "person" : "people"} ({price.extraSeats} ×{" "}
                {formatPrice(tier.perSeatAbove)})
              </dt>
              <dd className="font-bold text-ink">+{formatPrice(price.seatFee)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-ink">Delivery: {delivery?.label ?? "Virtual"}</dt>
            <dd className="font-bold text-ink">
              {inPerson ? "Quoted by a consultant" : price.delivery === 0 ? "Included" : `+${formatPrice(price.delivery)}`}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-stone/25 pt-4">
            <dt className="text-ink">Starting at</dt>
            <dd className="text-right">
              <span className="text-3xl font-bold text-ink">{formatPrice(price.total)}</span>{" "}
              <span className="text-sm text-stone">{CURRENCY}</span>
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm text-stone">
          {tier.name} includes up to {tier.includedSeats} people.
        </p>
        {inPerson && (
          <p className="mt-2 text-sm text-stone">
            Travel to your workplace is priced by a consultant once they know where you are, so it
            is not in the total above.
          </p>
        )}
        <p className="mt-2 text-sm text-stone">{price.addOnsNote}</p>
      </div>
    </section>
  );
}
