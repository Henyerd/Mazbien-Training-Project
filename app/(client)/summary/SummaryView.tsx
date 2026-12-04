"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useBlueprint } from "@/components/BlueprintProvider";
import Button from "@/components/Button";
import ConsentCheckbox from "@/components/ConsentCheckbox";
import ContactFields from "@/components/ContactFields";
import Container from "@/components/Container";
import Field, { inputClass } from "@/components/FormField";
import PriceBreakdown from "@/components/PriceBreakdown";
import { slotLabel } from "@/lib/availability";
import { IN_PERSON_DELIVERY_ID } from "@/lib/blueprint-data";
import { submitRequest } from "@/lib/submit-request";
import { contactErrors } from "@/lib/validation";
import {
  getSelectedTier,
  parseHeadcount,
  useIntake,
  useIntakeGuard,
} from "../intake-context";

export default function SummaryView() {
  const { intake, update } = useIntake();
  const blueprint = useBlueprint();
  const allowed = useIntakeGuard("recommendation");
  const router = useRouter();
  const tier = getSelectedTier(blueprint, intake);
  const sent = useRef(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [consent, setConsent] = useState(false);

  // Goals no package covers leave nothing to summarise: go back to the explanation.
  useEffect(() => {
    if (allowed && !tier) router.replace("/recommendation");
  }, [allowed, tier, router]);

  if (!allowed || !tier) return null;

  const headcount = parseHeadcount(intake.headcount) ?? 1;
  const errors = contactErrors(intake.contactName, intake.contactEmail);
  const detailsOk = !errors.name && !errors.email;
  const canSend = detailsOk && consent;

  async function send(type: "reserved" | "call") {
    if (!canSend || !tier || sent.current) return;
    sent.current = true; // a quick double-click shouldn't save two requests
    setSending(true);
    setFailed(false);
    try {
      const saved = await submitRequest(intake, tier, type);
      update({
        requestId: saved.id,
        requestType: type,
        sentPackageId: saved.packageId ?? "",
        sentSlotDay: saved.slotDay ?? "",
        sentSlotPart: saved.slotPart ?? "",
      });
      router.push(`/confirmation?type=${type}`);
    } catch (error) {
      console.error(error);
      sent.current = false; // let them try again
      setSending(false);
      setFailed(true);
    }
  }

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Here&apos;s your plan</h1>
      <p className="mt-3 text-lg text-ink">
        Check the details, then reserve your package or talk to an expert.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="space-y-6">
          <section
            aria-labelledby="recap-heading"
            className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
          >
            <h2 id="recap-heading" className="text-xl font-bold text-ink">
              Your team and package
            </h2>
            <dl className="mt-4 space-y-3">
              <div className="flex justify-between gap-4">
                <dt className="text-stone">Team</dt>
                <dd className="text-right font-bold text-ink">{intake.team}</dd>
              </div>
              {intake.company.trim() !== "" && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Company</dt>
                  <dd className="text-right font-bold text-ink">{intake.company.trim()}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-stone">People</dt>
                <dd className="text-right font-bold text-ink">{headcount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone">Package</dt>
                <dd className="text-right font-bold text-ink">
                  {tier.name} · {tier.lengthDays} days
                </dd>
              </div>
              {intake.delivery === IN_PERSON_DELIVERY_ID && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Training date</dt>
                  <dd className="text-right font-bold text-ink">
                    {slotLabel(intake.slotDay, intake.slotPart) || "A consultant will confirm your date"}
                  </dd>
                </div>
              )}
            </dl>

            <h3 className="mt-6 font-bold text-ink">What&apos;s included</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {blueprint.getAllInclusions(tier.id).map((item) => (
                <li key={item} className="text-ink">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <PriceBreakdown tier={tier} deliveryId={intake.delivery} headcount={headcount} />
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          noValidate
          className="space-y-6 rounded-2xl bg-white p-6 shadow-card sm:p-8 lg:sticky lg:top-6"
        >
          <h2 className="text-xl font-bold text-ink">Your contact details</h2>
          <ContactFields
            name={intake.contactName}
            email={intake.contactEmail}
            onChange={update}
          />
          <Field id="contact-phone" label="Phone" optional>
            <input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              value={intake.contactPhone}
              onChange={(e) => update({ contactPhone: e.target.value })}
              className={inputClass}
            />
          </Field>

          <ConsentCheckbox checked={consent} onChange={setConsent} />

          <div className="flex flex-col gap-3 pt-2">
            <Button disabled={!canSend || sending} onClick={() => send("reserved")}>
              {sending ? "Sending…" : "Reserve this package"}
            </Button>
            <Button variant="secondary" disabled={!canSend || sending} onClick={() => send("call")}>
              Talk to a Mazbien expert
            </Button>
            {failed && (
              <p role="alert" className="text-sm text-ink">
                We couldn&apos;t send your request. Please check your details and try again.
              </p>
            )}
            {!detailsOk && (
              <p className="text-sm text-stone">Add your name and a valid work email to continue.</p>
            )}
            {detailsOk && !consent && (
              <p className="text-sm text-stone">Tick the box above to continue.</p>
            )}
            <p className="text-sm text-stone">
              No payment now. A Mazbien consultant will confirm your final price.
            </p>
          </div>
        </form>
      </div>

      <p className="mt-8">
        <Link
          href="/recommendation"
          className="font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          Back to my recommendation
        </Link>
      </p>
    </Container>
  );
}
