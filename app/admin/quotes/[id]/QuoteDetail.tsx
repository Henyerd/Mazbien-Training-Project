"use client";

import Link from "next/link";
import { useBlueprint } from "@/components/BlueprintProvider";
import Container from "@/components/Container";
import Field, { Select, inputClass } from "@/components/FormField";
import StatusPill from "@/components/StatusPill";
import { CURRENCY } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { updateRequest, useRequest } from "@/lib/request-store";
import {
  STATUSES,
  formatDate,
  getQuote,
  blockerLabels,
  handsOnLabel,
  painLabels,
  requestTitle,
  requestTypeLabel,
  type RequestStatus,
} from "@/lib/requests";

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-stone">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

export default function QuoteDetail({ id }: { id: string }) {
  const blueprint = useBlueprint();
  const { ready, request } = useRequest(id);

  const back = (
    <Link href="/admin/quotes" className={linkClass}>
      Back to all requests
    </Link>
  );

  if (!ready) return null;

  if (!request) {
    return (
      <Container className="py-8 sm:py-12">
        <h1 className="text-3xl font-bold text-ink">Request not found</h1>
        <p className="mt-3 text-ink">
          It may have been cleared from this browser. Saved requests only exist in the browser they
          were sent from.
        </p>
        <p className="mt-6">{back}</p>
      </Container>
    );
  }

  const quote = getQuote(blueprint, request);
  const pains = painLabels(blueprint, request.pains).map((label) =>
    label === "Something else" && request.painOther ? `Something else: ${request.painOther}` : label,
  );
  const blockers = blockerLabels(request.blockers).map((label) =>
    label === "Something else" && request.blockerOther ? `Something else: ${request.blockerOther}` : label,
  );

  function toggleAddOn(addOnId: string, checked: boolean) {
    const current = request!.addOns;
    updateRequest(request!.id, {
      addOns: checked ? [...current.filter((a) => a !== addOnId), addOnId] : current.filter((a) => a !== addOnId),
    });
  }

  return (
    <Container className="py-8 sm:py-12">
      <p>{back}</p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{requestTitle(request)}</h1>
        <StatusPill status={request.status} />
      </div>
      <p className="mt-2 text-stone">
        {requestTypeLabel(request)} · sent {formatDate(request.createdAt)}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="space-y-6">
          <section
            aria-labelledby="client-heading"
            className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
          >
            <h2 id="client-heading" className="text-xl font-bold text-ink">
              Client
            </h2>
            <dl className="mt-4 space-y-4">
              <Row label="Company">{request.company || "Not given"}</Row>
              <Row label="Contact">
                {request.contactName || "Not given"}
                <br />
                {request.contactEmail}
                {request.contactPhone && (
                  <>
                    <br />
                    {request.contactPhone}
                  </>
                )}
              </Row>
              <Row label="Team">{request.team || "Not given"}</Row>
              <Row label="Headcount">{request.headcount ?? "Not given"}</Row>
              <Row label="Pains selected">
                {pains.length > 0 ? (
                  <ul className="space-y-1">
                    {pains.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                ) : (
                  "None"
                )}
              </Row>
              <Row label="Held back by">{blockers.length > 0 ? blockers.join(", ") : "Not given"}</Row>
              {request.source === "expert" && (
                <Row label="Message">{request.expertMessage || "Nothing added"}</Row>
              )}
              <Row label="Hands-on">{handsOnLabel(request.handsOn)}</Row>
              <Row label="AI use today">{request.aiUse || "Not given"}</Row>
              <Row label="3-month success">{request.success || "Nothing added"}</Row>
              <Row label="Tried before">{request.tried || "Nothing added"}</Row>
              <Row label="Delivery">{blueprint.deliveryLabel(request.delivery)}</Row>
            </dl>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
            <Field id="consultant-notes" label="Consultant notes">
              <textarea
                id="consultant-notes"
                rows={5}
                value={request.consultantNotes}
                onChange={(e) => updateRequest(request.id, { consultantNotes: e.target.value })}
                className={inputClass}
              />
            </Field>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
            <Field id="status" label="Status">
              <Select
                id="status"
                value={request.status}
                onChange={(e) =>
                  updateRequest(request.id, { status: e.target.value as RequestStatus })
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </Field>
          </section>

          {quote ? (
            <>
              <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
                <fieldset>
                  <legend className="text-xl font-bold text-ink">Add-ons</legend>
                  <p className="mt-1 text-sm text-stone">
                    Single modules from higher packages, tailored to the client&apos;s industry.
                  </p>
                  <div className="mt-4 space-y-3">
                    {blueprint.availableAddOns(quote.tier.id).map((addOn) => (
                      <label
                        key={addOn.id}
                        className="flex cursor-pointer items-start gap-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-navy"
                      >
                        <input
                          type="checkbox"
                          checked={request.addOns.includes(addOn.id)}
                          onChange={(e) => toggleAddOn(addOn.id, e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-navy"
                        />
                        <span className="flex-1 text-ink">{addOn.label}</span>
                        <span className="text-stone">+{formatPrice(addOn.price)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </section>

              <section
                aria-labelledby="quote-heading"
                className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
              >
                <h2 id="quote-heading" className="text-xl font-bold text-ink">
                  Quote summary
                </h2>
                <div aria-live="polite">
                  <dl className="mt-4 space-y-3">
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink">{quote.tier.name} package</dt>
                      <dd className="font-bold text-ink">{formatPrice(quote.base)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink">Delivery: {quote.deliveryLabel}</dt>
                      <dd className="font-bold text-ink">
                        {quote.delivery === 0 ? "Included" : `+${formatPrice(quote.delivery)}`}
                      </dd>
                    </div>
                    {quote.addOns.map((addOn) => (
                      <div key={addOn.id} className="flex justify-between gap-4">
                        <dt className="text-ink">{addOn.label}</dt>
                        <dd className="font-bold text-ink">+{formatPrice(addOn.price)}</dd>
                      </div>
                    ))}
                    <div className="flex items-baseline justify-between gap-4 border-t border-stone/25 pt-4">
                      <dt className="text-ink">Updated total</dt>
                      <dd className="text-right">
                        <span className="text-3xl font-bold text-ink">{formatPrice(quote.total)}</span>{" "}
                        <span className="text-sm text-stone">{CURRENCY}</span>
                      </dd>
                    </div>
                  </dl>
                  {quote.headcountNote && (
                    <p className="mt-4 text-sm text-stone">{quote.headcountNote}</p>
                  )}
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-xl font-bold text-ink">Custom plan</h2>
              <p className="mt-2 text-ink">
                This request has no package or price. Use the consultant notes to track the
                conversation.
              </p>
            </section>
          )}
        </div>
      </div>
    </Container>
  );
}
