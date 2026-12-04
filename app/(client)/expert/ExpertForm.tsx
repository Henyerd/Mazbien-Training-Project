"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import ConsentCheckbox from "@/components/ConsentCheckbox";
import ContactFields from "@/components/ContactFields";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import { submitRequest } from "@/lib/submit-request";
import { contactErrors } from "@/lib/validation";
import { useIntake } from "../intake-context";

export default function ExpertForm() {
  const { intake, update } = useIntake();
  const router = useRouter();
  const errors = contactErrors(intake.contactName, intake.contactEmail);
  const [consent, setConsent] = useState(false);
  const canSend = !errors.name && !errors.email && consent;
  const sent = useRef(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [messageTouched, setMessageTouched] = useState(false);
  const messageMissing = intake.expertMessage.trim() === "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend || messageMissing || sent.current) return;
    sent.current = true; // a quick double-click shouldn't save two requests
    setSending(true);
    setFailed(false);
    try {
      const saved = await submitRequest(intake, null, "expert");
      update({ requestId: saved.id, requestType: "expert", sentPackageId: "" });
      router.push("/confirmation?type=call");
    } catch (error) {
      console.error(error);
      sent.current = false; // let them try again
      setSending(false);
      setFailed(true);
    }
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
        <Field
          id="expert-message"
          label="What would you like help with?"
          error={messageTouched && messageMissing ? "Add a few words about what you need." : null}
        >
          <textarea
            id="expert-message"
            rows={4}
            value={intake.expertMessage}
            onChange={(e) => update({ expertMessage: e.target.value })}
            onBlur={() => setMessageTouched(true)}
            aria-invalid={messageTouched && messageMissing}
            aria-describedby={messageTouched && messageMissing ? "expert-message-error" : undefined}
            className={inputClass}
          />
        </Field>
        <ConsentCheckbox checked={consent} onChange={setConsent} />

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button type="submit" disabled={!canSend || messageMissing || sending}>
            {sending ? "Sending…" : "Request a call"}
          </Button>
          {(!canSend || messageMissing) && (
            <p className="text-sm text-stone">
              Add your name, a valid work email and a short message, and tick the box, to continue.
            </p>
          )}
          {failed && (
            <p role="alert" className="text-sm text-ink">
              We couldn&apos;t send your request. Please check your details and try again.
            </p>
          )}
        </div>
      </form>
    </Container>
  );
}
