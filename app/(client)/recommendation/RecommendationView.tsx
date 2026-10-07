"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import PriceBreakdown from "@/components/PriceBreakdown";
import TierCard from "@/components/TierCard";
import { TIERS } from "@/lib/blueprint-data";
import { recommend, uncoveredGoals } from "@/lib/blueprint-logic";
import { parseHeadcount, useIntake, useIntakeGuard } from "../intake-context";

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

function ExpertBanner() {
  return (
    <p className="rounded-2xl border-2 border-navy bg-white p-5 text-ink shadow-card">
      Some of your goals need a custom plan. A Mazbien expert can help.{" "}
      <Link href="/expert" className={linkClass}>
        Talk to an expert
      </Link>
    </p>
  );
}

export default function RecommendationView() {
  const { intake, update } = useIntake();
  const allowed = useIntakeGuard("recommendation");
  const router = useRouter();
  const recommendation = useMemo(() => recommend(intake.goals), [intake.goals]);

  if (!allowed) return null;

  const { tier: recommended, needsExpert, summary, reasons } = recommendation;

  // Only goals no package covers (for example "AI agents…"): nothing to recommend.
  if (!recommended) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Your goals need a custom plan</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink">
          None of our packages cover the goals you picked. A Mazbien expert can build a plan for
          your team.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button href="/expert">Talk to an expert</Button>
          <Button href="/assess/goals" variant="secondary">
            Change my goals
          </Button>
        </div>
      </Container>
    );
  }

  // Until the client picks a package, the recommended one is selected.
  const selected = TIERS.find((t) => t.id === intake.tier) ?? recommended;
  const missed = uncoveredGoals(selected.id, intake.goals);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">
        We recommend {recommended.name} for your team
      </h1>
      <p className="mt-3 text-lg text-ink">{summary}</p>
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
        {TIERS.map((tier) => (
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
          This tier doesn&apos;t cover: {missed.map((g) => g.label).join(", ")}.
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
        <Button href="/assess/details" variant="secondary">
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
