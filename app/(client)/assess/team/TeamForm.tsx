"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import StepProgress from "@/components/StepProgress";
import { TEAM_OPTIONS } from "@/lib/blueprint-data";
import { parseHeadcount, useIntake } from "../../intake-context";

export default function TeamForm() {
  const { intake, update } = useIntake();
  const router = useRouter();
  const [touched, setTouched] = useState({ team: false, headcount: false });

  const teamError = intake.team === "" ? "Choose the team that will take the training." : null;
  const headcountError =
    intake.headcount.trim() === ""
      ? "Enter how many people will take the training."
      : parseHeadcount(intake.headcount) === null
        ? "Enter a whole number of 1 or more."
        : null;
  const canContinue = !teamError && !headcountError;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canContinue) {
      setTouched({ team: true, headcount: true });
      return;
    }
    router.push("/assess/goals");
  }

  return (
    <Container className="py-10 sm:py-14">
      <StepProgress current={1} />
      <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">Tell us about your team</h1>
      <p className="mt-3 max-w-xl text-lg text-ink">
        This helps us size your starting price. It takes about a minute.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <Field id="team" label="Which team is this training for?" error={touched.team ? teamError : null}>
          <select
            id="team"
            value={intake.team}
            onChange={(e) => update({ team: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, team: true }))}
            aria-invalid={touched.team && !!teamError}
            aria-describedby={touched.team && teamError ? "team-error" : undefined}
            className={inputClass}
          >
            <option value="">Select a team</option>
            {TEAM_OPTIONS.map((team) => (
              <option key={team} value={team}>
                {team}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="headcount"
          label="How many people will take the training?"
          error={touched.headcount ? headcountError : null}
        >
          <input
            id="headcount"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={intake.headcount}
            onChange={(e) => update({ headcount: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, headcount: true }))}
            aria-invalid={touched.headcount && !!headcountError}
            aria-describedby={touched.headcount && headcountError ? "headcount-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field id="company" label="Company name" optional>
          <input
            id="company"
            type="text"
            autoComplete="organization"
            value={intake.company}
            onChange={(e) => update({ company: e.target.value })}
            className={inputClass}
          />
        </Field>

        <div className="pt-2">
          <Button type="submit" disabled={!canContinue}>
            Continue
          </Button>
        </div>
      </form>
    </Container>
  );
}
