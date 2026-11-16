"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { useBlueprint } from "@/components/BlueprintProvider";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import RadioCard from "@/components/RadioCard";
import SlotPicker from "@/components/SlotPicker";
import StepProgress from "@/components/StepProgress";
import { AI_USE_OPTIONS, HANDS_ON_OPTIONS, IN_PERSON_DELIVERY_ID } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { useAvailability } from "@/lib/use-availability";
import { parseHeadcount, useIntake, useIntakeGuard } from "../../intake-context";
import MatchPanel from "../MatchPanel";

export default function GoalsForm() {
  const { intake, update } = useIntake();
  const { catalog, recommend } = useBlueprint();
  const allowed = useIntakeGuard("goals");
  const router = useRouter();
  const recommendation = useMemo(
    () => recommend(intake.pains, intake.handsOn),
    [recommend, intake.pains, intake.handsOn],
  );

  const inPerson = intake.delivery === IN_PERSON_DELIVERY_ID;
  const availability = useAvailability(inPerson);

  if (!allowed) return null;

  // When open dates come back, picking one is required. If none do, for any reason,
  // the client carries on and a consultant confirms the date.
  const slotPicked = availability.slots.some((s) => s.day === intake.slotDay && s.part === intake.slotPart);
  const needsSlot = inPerson && availability.status === "ok" && !slotPicked;
  const checkingDates = inPerson && availability.status === "loading";

  const complete =
    intake.handsOn !== "" && intake.aiUse !== "" && intake.delivery !== "" && !needsSlot && !checkingDates;
  const missing = [
    intake.handsOn === "" && "how hands-on the training should be",
    intake.aiUse === "" && "how comfortable your team is with AI",
    intake.delivery === "" && "how you would like it delivered",
    needsSlot && "a date for your in-person training",
  ].filter(Boolean);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (complete) router.push("/recommendation");
  }

  return (
    <Container className="py-10 sm:py-14">
      <StepProgress current={3} />
      <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">Your goals and delivery</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      >
        <div className="space-y-10 lg:col-start-1">
          <fieldset>
            <legend className="text-xl font-bold text-ink">How hands-on should the training be?</legend>
            <div className="mt-4 space-y-3">
              {HANDS_ON_OPTIONS.filter((o) => catalog.tiers.some((t) => t.id === o.id)).map((option) => (
                <RadioCard
                  key={option.id}
                  name="hands-on"
                  value={option.id}
                  label={option.label}
                  checked={intake.handsOn === option.id}
                  // Changing this can change the recommendation, so clear any package picked earlier.
                  onChange={() => update({ handsOn: option.id, tier: "" })}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xl font-bold text-ink">
              How comfortable is your team with AI today?
            </legend>
            <div className="mt-4 space-y-3">
              {AI_USE_OPTIONS.map((option) => (
                <RadioCard
                  key={option}
                  name="ai-use"
                  value={option}
                  label={option}
                  checked={intake.aiUse === option}
                  onChange={() => update({ aiUse: option })}
                />
              ))}
            </div>
          </fieldset>

          <div className="space-y-6">
            <Field id="success" label="What would success look like in 3 months?" optional>
              <textarea
                id="success"
                rows={3}
                value={intake.success}
                onChange={(e) => update({ success: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field id="tried" label="Anything you've tried that didn't work?" optional>
              <textarea
                id="tried"
                rows={3}
                value={intake.tried}
                onChange={(e) => update({ tried: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>

          <fieldset>
            <legend className="text-xl font-bold text-ink">
              How would you like the training delivered?
            </legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {catalog.deliveryOptions.map((option) => (
                <RadioCard
                  key={option.id}
                  name="delivery"
                  value={option.id}
                  label={option.label}
                  detail={
                    option.id === IN_PERSON_DELIVERY_ID
                      ? `+${formatPrice((recommendation.tier ?? catalog.tiers[0]).deliveryFee)}`
                      : "Included"
                  }
                  checked={intake.delivery === option.id}
                  onChange={() =>
                    update({
                      delivery: option.id,
                      // A date only belongs with in-person delivery.
                      ...(option.id === IN_PERSON_DELIVERY_ID ? {} : { slotDay: "", slotPart: "" }),
                    })
                  }
                />
              ))}
            </div>
          </fieldset>

          <SlotPicker
            availability={availability}
            day={intake.slotDay}
            part={intake.slotPart}
            onChange={(slot) => update({ slotDay: slot.day, slotPart: slot.part })}
          />

          <div className="flex flex-wrap items-center gap-4">
            <Button href="/assess/pains" variant="secondary">
              Back
            </Button>
            <Button type="submit" disabled={!complete}>
              See my recommendation
            </Button>
            {!complete && (
              <p className="text-sm text-stone">
                {missing.length > 0
                  ? `Choose ${missing.join(", ")} to continue.`
                  : "Checking available dates…"}
              </p>
            )}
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
