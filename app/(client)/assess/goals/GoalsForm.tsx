"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import GoalCard from "@/components/GoalCard";
import StepProgress from "@/components/StepProgress";
import { GOALS } from "@/lib/blueprint-data";
import { recommend } from "@/lib/blueprint-logic";
import { parseHeadcount, useIntake, useIntakeGuard } from "../../intake-context";
import MatchPanel from "./MatchPanel";

export default function GoalsForm() {
  const { intake, update } = useIntake();
  const allowed = useIntakeGuard("goals");
  const router = useRouter();
  const recommendation = useMemo(() => recommend(intake.goals), [intake.goals]);

  if (!allowed) return null;

  function toggle(id: string, checked: boolean) {
    // Changing goals clears any package picked earlier, so the new recommendation applies.
    update((prev) => ({
      goals: checked ? [...prev.goals.filter((g) => g !== id), id] : prev.goals.filter((g) => g !== id),
      tier: "",
    }));
  }

  const hasGoals = intake.goals.length > 0;

  return (
    <Container className="py-10 sm:py-14">
      <StepProgress current={2} />
      <h1 id="goals-heading" className="mt-6 text-3xl font-bold text-ink sm:text-4xl">
        What do you want your team to be able to do?
      </h1>
      <p className="mt-3 text-lg text-ink">Pick everything that applies.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div
          role="group"
          aria-labelledby="goals-heading"
          className="grid gap-4 sm:grid-cols-2 lg:col-start-1"
        >
          {GOALS.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              checked={intake.goals.includes(goal.id)}
              onChange={(checked) => toggle(goal.id, checked)}
            />
          ))}
        </div>

        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <MatchPanel
            recommendation={recommendation}
            headcount={parseHeadcount(intake.headcount) ?? 1}
          />
        </aside>

        <div className="space-y-6 lg:col-start-1">
          <Field id="notes" label="Anything else we should know?" optional>
            <textarea
              id="notes"
              rows={4}
              value={intake.notes}
              onChange={(e) => update({ notes: e.target.value })}
              className={inputClass}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-4">
            <Button href="/assess/team" variant="secondary">
              Back
            </Button>
            <Button disabled={!hasGoals} onClick={() => router.push("/assess/details")}>
              Continue
            </Button>
            {!hasGoals && <p className="text-sm text-stone">Pick at least one goal to continue.</p>}
          </div>
        </div>
      </div>
    </Container>
  );
}
