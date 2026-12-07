"use client";

import { CURRENCY, type Tier } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import Button from "./Button";
import { useBlueprint } from "./BlueprintProvider";

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`h-5 w-5 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

/**
 * A package card. On /packages it is display-only. On /recommendation, pass
 * `onSelect` to add a Select button, plus `recommended` and `selected` for the
 * badge, navy border and Selected state.
 */
export default function TierCard({
  tier,
  recommended = false,
  selected = false,
  onSelect,
}: {
  tier: Tier;
  recommended?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { catalog } = useBlueprint();
  const index = catalog.tiers.findIndex((t) => t.id === tier.id);
  const below = index > 0 ? catalog.tiers[index - 1] : null;
  // The ladder reads navy at the bottom through to coral at the top.
  const accent = ["bg-navy", "bg-gradient-to-r from-navy to-coral", "bg-coral"][index] ?? "bg-navy";
  // The middle package suits most teams, so it is the one to point at.
  const popular = index === 1 && !recommended;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-card ${
        recommended ? "border-navy" : "border-transparent"
      }`}
    >
      <div aria-hidden="true" className={`h-1.5 w-full ${accent}`} />
      <div className="flex flex-1 flex-col p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold text-ink">{tier.name}</h2>
        {recommended && (
          <span className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
            Recommended
          </span>
        )}
        {popular && (
          <span className="rounded-full bg-coral/15 px-3 py-1 text-xs font-bold text-coral">
            Most popular
          </span>
        )}
      </div>
      <p className="mt-1 text-stone">{tier.tagline}</p>

      <p className="mt-6 flex items-baseline gap-2">
        <span className="text-4xl font-bold text-navy">{formatPrice(tier.basePrice)}</span>
        <span className="text-sm text-stone">{CURRENCY}</span>
      </p>
      <p className="mt-1 text-sm text-stone">
        {tier.lengthDays === 1 ? "1 day" : `${tier.lengthDays} days`} · covers up to{" "}
        {tier.includedSeats} people, then {formatPrice(tier.perSeatAbove)} each
      </p>

      <p className="mt-6 font-bold text-ink">
        {below ? `Everything in ${below.name}, plus:` : "Includes:"}
      </p>
      <ul className="mt-3 space-y-3">
        {tier.inclusions.map((item, i) => (
          <li key={item} className="flex gap-2 text-ink">
            <CheckIcon className="mt-1 text-coral" />
            <span>
              {item}
              {tier.inclusionDetails[i] && (
                <span className="mt-1 block text-sm text-stone">{tier.inclusionDetails[i]}</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {onSelect && (
        <div className="mt-auto flex flex-col pt-8">
          <Button
            variant="secondary"
            onClick={onSelect}
            aria-pressed={selected}
            className={`gap-2 ${selected ? "bg-navy! text-white!" : ""}`}
          >
            {selected && <CheckIcon className="h-4 w-4" />}
            {selected ? "Selected" : "Select"}
            <span className="sr-only"> {tier.name}</span>
          </Button>
        </div>
      )}
      </div>
    </article>
  );
}
