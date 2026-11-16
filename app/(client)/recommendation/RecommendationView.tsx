"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import PriceBreakdown from "@/components/PriceBreakdown";
import TierCard from "@/components/TierCard";
import { useBlueprint } from "@/components/BlueprintProvider";
import { useAuth } from "@/components/AuthProvider";
import { useAiRecommendation } from "@/lib/use-ai-recommendation";
import { parseHeadcount, useIntake, useIntakeGuard } from "../intake-context";

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

function ExpertBanner() {
  return (
    <p className="rounded-2xl border-2 border-navy bg-white p-5 text-ink shadow-card">
      Some of your needs call for a custom plan. A Mazbien expert can help.{" "}
      <Link href="/expert" className={linkClass}>
        Talk to an expert
      </Link>
    </p>
  );
}

/** Shown for a moment while the AI reads a signed-in client's answers (at most 8 seconds). */
function ReadingYourAnswers() {
  return (
    <Container className="py-10 sm:py-14">
      <div aria-live="polite" role="status" className="max-w-3xl">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Reading your answers…</h1>
        <p className="mt-3 text-lg text-ink">
          We&apos;re matching what you told us to the right package.
        </p>
        <div aria-hidden="true" className="mt-6 space-y-3">
          <div className="h-4 w-full animate-pulse rounded-full bg-navy/10" />
          <div className="h-4 w-5/6 animate-pulse rounded-full bg-navy/10" />
          <div className="h-4 w-2/3 animate-pulse rounded-full bg-navy/10" />
        </div>
      </div>
    </Container>
  );
}

export default function RecommendationView() {
  const { intake, update } = useIntake();
  const { catalog, recommend, uncoveredPains } = useBlueprint();
  const allowed = useIntakeGuard("recommendation");
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const ai = useAiRecommendation();
  const recommendation = useMemo(
    () => recommend(intake.pains, intake.handsOn),
    [recommend, intake.pains, intake.handsOn],
  );

  if (!allowed) return null;

  const { tier: rulesTier, needsExpert, summary, reasons } = recommendation;

  // The hands-on answer is required, so a package always fits by this point.
  if (!rulesTier) return null;

  // A signed-in client with free text waits a moment for the AI, so the recommendation doesn't change under them.
  if (ai.status === "loading") return <ReadingYourAnswers />;

  // The AI's package replaces the rules-based one only if it is a real package on this page.
  // (The route has already refused anything below what the picked pains need.)
  const aiTier = ai.status === "ready" ? (catalog.tiers.find((t) => t.id === ai.tier) ?? null) : null;
  const recommended = aiTier ?? rulesTier;
  const aiRationale = aiTier && ai.status === "ready" ? ai.rationale : null;

  // Until the client picks a package, the recommended one is selected.
  const selected = catalog.tiers.find((t) => t.id === intake.tier) ?? recommended;
  const missed = uncoveredPains(selected.id, intake.pains);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">
        We recommend {recommended.name} for your team
      </h1>
      {aiRationale ? (
        <div className="mt-3 max-w-3xl">
          <p className="text-lg text-ink">{aiRationale}</p>
          <p className="mt-2 text-sm text-stone">Written by AI from your answers.</p>
        </div>
      ) : (
        <p className="mt-3 text-lg text-ink">{summary}</p>
      )}
      {/* Signed-out clients who wrote free text can get a personal explanation by signing in. */}
      {!authLoading && !user && ai.couldOffer && (
        <p className="mt-4 max-w-3xl rounded-2xl bg-white p-4 text-ink shadow-card">
          Want an explanation written for what you described?{" "}
          <Link href="/login?next=%2Frecommendation" className={linkClass}>
            Sign in
          </Link>{" "}
          or{" "}
          <Link href="/signup?next=%2Frecommendation" className={linkClass}>
            create an account
          </Link>{" "}
          for a personalised explanation.
        </p>
      )}
      <ul className="mt-4 max-w-3xl space-y-2">
        {reasons.map((reason) => (
          <li key={reason} className="text-ink">
            {reason}
          </li>
        ))}
      </ul>

      {needsExpert && (
        <div className="mt-6 max-w-3xl">
          <ExpertBanner />
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {catalog.tiers.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            recommended={tier.id === recommended.id}
            selected={tier.id === selected.id}
            onSelect={() => update({ tier: tier.id })}
          />
        ))}
      </div>

      {missed.length > 0 && (
        <p className="mt-4 text-sm text-stone">
          This tier doesn&apos;t cover: {missed.map((p) => p.label).join(", ")}.
        </p>
      )}

      <div className="mt-10 max-w-2xl">
        <PriceBreakdown
          tier={selected}
          deliveryId={intake.delivery}
          headcount={parseHeadcount(intake.headcount) ?? 1}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button href="/assess/goals" variant="secondary">
          Back
        </Button>
        <Button
          onClick={() => {
            update({ tier: selected.id });
            router.push("/summary");
          }}
        >
          Continue
        </Button>
      </div>
    </Container>
  );
}
