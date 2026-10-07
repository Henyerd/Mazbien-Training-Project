import { CURRENCY, INCLUDED_HEADCOUNT, TIERS, type Tier } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="mt-0.5 h-5 w-5 shrink-0 text-navy"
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

export default function TierCard({ tier }: { tier: Tier }) {
  const index = TIERS.findIndex((t) => t.id === tier.id);
  const below = index > 0 ? TIERS[index - 1] : null;

  return (
    <article className="flex flex-col rounded-2xl bg-white p-6 shadow-card sm:p-8">
      <h2 className="text-2xl font-bold text-ink">{tier.name}</h2>
      <p className="mt-1 text-stone">{tier.tagline}</p>

      <p className="mt-6 flex items-baseline gap-2">
        <span className="text-4xl font-bold text-ink">{formatPrice(tier.basePrice)}</span>
        <span className="text-sm text-stone">{CURRENCY}</span>
      </p>
      <p className="mt-1 text-sm text-stone">
        {tier.lengthDays} days · covers 1 to {INCLUDED_HEADCOUNT} people
      </p>

      <p className="mt-6 font-bold text-ink">
        {below ? `Everything in ${below.name}, plus:` : "Includes:"}
      </p>
      <ul className="mt-3 space-y-2">
        {tier.inclusions.map((item) => (
          <li key={item} className="flex gap-2 text-ink">
            <CheckIcon />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
