import Link from "next/link";
import { CURRENCY } from "@/lib/blueprint-data";
import { calculatePrice, formatPrice, type Recommendation } from "@/lib/blueprint-logic";

export default function MatchPanel({
  recommendation,
  headcount,
}: {
  recommendation: Recommendation;
  headcount: number;
}) {
  const { tier, needsExpert, summary } = recommendation;
  const headcountNote = tier ? calculatePrice(tier.id, "virtual", headcount).headcountNote : null;

  return (
    <section
      aria-labelledby="match-heading"
      className="rounded-2xl bg-white p-6 shadow-card lg:sticky lg:top-6"
    >
      <h2 id="match-heading" className="text-sm font-bold uppercase tracking-wide text-stone">
        Your match
      </h2>

      {/* Announced to screen readers whenever the match changes. */}
      <div aria-live="polite" className="mt-3">
        {tier ? (
          <>
            <p className="text-3xl font-bold text-navy">{tier.name}</p>
            <p className="mt-3 text-ink">
              <span className="text-sm text-stone">Starting at</span>
              <br />
              <span className="text-2xl font-bold">{formatPrice(tier.basePrice)}</span>{" "}
              <span className="text-sm text-stone">{CURRENCY}</span>
            </p>
            <p className="mt-3 text-ink">{summary}</p>
            {headcountNote && <p className="mt-3 text-sm text-stone">{headcountNote}</p>}
          </>
        ) : (
          <p className="text-ink">
            {needsExpert
              ? "Pick any other pain to also see a package match."
              : "Pick at least one pain to see your match"}
          </p>
        )}

        {needsExpert && (
          <p className="mt-4 border-t border-stone/25 pt-4 text-ink">
            Some of your goals need a custom plan. A Mazbien expert can help.{" "}
            <Link
              href="/expert"
              className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              Talk to an expert
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
