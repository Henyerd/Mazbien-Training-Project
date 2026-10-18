"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import CheckCard from "@/components/CheckCard";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { useBlueprint } from "@/components/BlueprintProvider";
import StepProgress from "@/components/StepProgress";
import { BLOCKERS, COPY, DATA_SAFETY_BLOCKER, MAX_PAINS } from "@/lib/blueprint-data";
import { painsDone, parseHeadcount, useIntake, useIntakeGuard } from "../../intake-context";
import MatchPanel from "../MatchPanel";

export default function PainsForm() {
  const { intake, update } = useIntake();
  const { catalog, recommend } = useBlueprint();
  const allowed = useIntakeGuard("pains");
  const router = useRouter();
  const recommendation = useMemo(
    () => recommend(intake.pains, intake.handsOn),
    [recommend, intake.pains, intake.handsOn],
  );

  if (!allowed) return null;

  function togglePain(id: string, checked: boolean) {
    // Changing pains clears any package picked earlier, so the new recommendation applies.
    update((prev) => ({
      pains: checked ? [...prev.pains.filter((p) => p !== id), id] : prev.pains.filter((p) => p !== id),
      tier: "",
    }));
  }

  function toggleBlocker(id: string, checked: boolean) {
    update((prev) => ({
      blockers: checked
        ? [...prev.blockers.filter((b) => b !== id), id]
        : prev.blockers.filter((b) => b !== id),
    }));
  }

  const atLimit = intake.pains.length >= MAX_PAINS;
  const otherPicked = intake.pains.includes("other");
  const otherMissing = otherPicked && intake.painOther.trim() === "";
  const blockerOtherPicked = intake.blockers.includes("other");
  const blockerOtherMissing = blockerOtherPicked && intake.blockerOther.trim() === "";
  const complete = painsDone(intake);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (complete) router.push("/assess/goals");
  }

  return (
    <Container className="py-10 sm:py-14">
      <StepProgress current={2} />
      <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">Where is your team losing time?</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      >
        <div className="space-y-10 lg:col-start-1">
          <fieldset>
            <legend className="text-xl font-bold text-ink">Pick up to {MAX_PAINS}.</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {catalog.pains.map((pain) => {
                const checked = intake.pains.includes(pain.id);
                return (
                  <CheckCard
                    key={pain.id}
                    label={pain.label}
                    checked={checked}
                    disabled={atLimit && !checked}
                    onChange={(c) => togglePain(pain.id, c)}
                  />
                );
              })}
            </div>
            {atLimit && (
              <p className="mt-3 text-sm text-stone">
                You&apos;ve picked {MAX_PAINS}. Untick one to choose a different one.
              </p>
            )}
            {intake.pains.length === 0 && (
              <p className="mt-3 text-sm text-stone">Pick at least one to continue.</p>
            )}
            {otherPicked && (
              <div className="mt-6">
                <Field
                  id="pain-other"
                  label="Tell us what else is taking up your team's time"
                  error={otherMissing ? "Add a few words about it to continue." : null}
                >
                  <input
                    id="pain-other"
                    type="text"
                    value={intake.painOther}
                    onChange={(e) => update({ painOther: e.target.value })}
                    aria-invalid={otherMissing}
                    aria-describedby={otherMissing ? "pain-other-error" : undefined}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-xl font-bold text-ink">
              What&apos;s held you back from using AI?
            </legend>
            <p className="mt-1 text-ink">Pick any that apply.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {BLOCKERS.map((blocker) => (
                <CheckCard
                  key={blocker.id}
                  label={blocker.label}
                  checked={intake.blockers.includes(blocker.id)}
                  onChange={(c) => toggleBlocker(blocker.id, c)}
                />
              ))}
            </div>
            {intake.blockers.includes(DATA_SAFETY_BLOCKER) && (
              <p className="mt-3 text-sm text-stone">{COPY.dataSafetyNote}</p>
            )}
            {blockerOtherPicked && (
              <div className="mt-6">
                <Field
                  id="blocker-other"
                  label="Tell us what else has held you back"
                  error={blockerOtherMissing ? "Add a few words about it to continue." : null}
                >
                  <input
                    id="blocker-other"
                    type="text"
                    value={intake.blockerOther}
                    onChange={(e) => update({ blockerOther: e.target.value })}
                    aria-invalid={blockerOtherMissing}
                    aria-describedby={blockerOtherMissing ? "blocker-other-error" : undefined}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-4">
            <Button href="/assess/team" variant="secondary">
              Back
            </Button>
            <Button type="submit" disabled={!complete}>
              Continue
            </Button>
          </div>
        </div>

        <aside className="lg:col-start-2 lg:row-start-1">
          <MatchPanel
            recommendation={recommendation}
            headcount={parseHeadcount(intake.headcount) ?? 1}
          />
        </aside>
      </form>
    </Container>
  );
}
