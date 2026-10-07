"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import StepProgress from "@/components/StepProgress";
import { AI_USE_OPTIONS, DELIVERY_OPTIONS } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { useIntake, useIntakeGuard } from "../../intake-context";

const choiceFocus =
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy";

function RadioMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
        checked ? "border-navy" : "border-stone/50"
      }`}
    >
      {checked && <span className="h-3 w-3 rounded-full bg-navy" />}
    </span>
  );
}

export default function DetailsForm() {
  const { intake, update } = useIntake();
  const allowed = useIntakeGuard("details");
  const router = useRouter();

  if (!allowed) return null;

  const complete = intake.aiUse !== "" && intake.delivery !== "";
  // Once one question is answered, say which one is still missing.
  const aiUseMissing = intake.aiUse === "" && intake.delivery !== "";
  const deliveryMissing = intake.delivery === "" && intake.aiUse !== "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (complete) router.push("/recommendation");
  }

  return (
    <Container className="py-10 sm:py-14">
      <StepProgress current={3} />
      <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">A couple of last details</h1>

      <form onSubmit={handleSubmit} className="mt-8 max-w-3xl space-y-10">
        <fieldset>
          <legend className="text-xl font-bold text-ink">How does your team use AI today?</legend>
          <div className="mt-4 space-y-3">
            {AI_USE_OPTIONS.map((option) => {
              const checked = intake.aiUse === option;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white p-5 shadow-card transition-colors ${choiceFocus} ${
                    checked ? "border-navy" : "border-transparent hover:border-navy/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="ai-use"
                    value={option}
                    checked={checked}
                    onChange={() => update({ aiUse: option })}
                    className="sr-only"
                  />
                  <RadioMark checked={checked} />
                  <span className="font-bold text-ink">{option}</span>
                </label>
              );
            })}
          </div>
          {aiUseMissing && (
            <p className="mt-3 text-sm text-stone">Choose how your team uses AI today.</p>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-xl font-bold text-ink">
            How would you like the training delivered?
          </legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {DELIVERY_OPTIONS.map((option) => {
              const checked = intake.delivery === option.id;
              return (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white p-5 shadow-card transition-colors ${choiceFocus} ${
                    checked ? "border-navy" : "border-transparent hover:border-navy/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery"
                    value={option.id}
                    checked={checked}
                    onChange={() => update({ delivery: option.id })}
                    className="sr-only"
                  />
                  <RadioMark checked={checked} />
                  <span>
                    <span className="block font-bold text-ink">{option.label}</span>
                    <span className="mt-1 block text-stone">
                      {option.fee === 0 ? "Included" : `+${formatPrice(option.fee)}`}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {deliveryMissing && (
            <p className="mt-3 text-sm text-stone">Choose how you would like the training delivered.</p>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center gap-4">
          <Button href="/assess/goals" variant="secondary">
            Back
          </Button>
          <Button type="submit" disabled={!complete}>
            See my recommendation
          </Button>
          {!complete && (
            <p className="text-sm text-stone">Answer both questions to see your recommendation.</p>
          )}
        </div>
      </form>
    </Container>
  );
}
