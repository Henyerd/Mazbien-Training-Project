"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useBlueprint } from "@/components/BlueprintProvider";
import Button from "@/components/Button";
import ContactFields from "@/components/ContactFields";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { saveRequest } from "@/lib/request-store";
import { createRequest } from "@/lib/requests";
import { contactErrors } from "@/lib/validation";
import { useIntake } from "../intake-context";

export default function ExpertForm() {
  const { intake, update } = useIntake();
  const blueprint = useBlueprint();
  const router = useRouter();
  const errors = contactErrors(intake.contactName, intake.contactEmail);
  const canSend = !errors.name && !errors.email;
  const sent = useRef(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend || sent.current) return;
    sent.current = true; // a quick double-click shouldn't save two requests
    // A custom-plan request has no package or price, whatever the client answered earlier.
    const id = saveRequest(createRequest(blueprint, intake, null, "call", "expert"));
    update({ requestId: id });
    router.push("/confirmation?type=call");
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Let&apos;s build a custom plan.</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink">
        Work on AI agents, governance, policy, and your company&apos;s own data is tailored to each
        organization, so it isn&apos;t part of our standard packages. A Mazbien expert will talk
        through what you need and shape a plan around it.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-xl space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8"
      >
        <ContactFields
          name={intake.contactName}
          email={intake.contactEmail}
          onChange={update}
        />
        <Field id="expert-message" label="What would you like help with?" optional>
          <textarea
            id="expert-message"
            rows={4}
            value={intake.expertMessage}
            onChange={(e) => update({ expertMessage: e.target.value })}
            className={inputClass}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button type="submit" disabled={!canSend}>
            Request a call
          </Button>
          {!canSend && (
            <p className="text-sm text-stone">Add your name and a valid work email to continue.</p>
          )}
        </div>
      </form>
    </Container>
  );
}
