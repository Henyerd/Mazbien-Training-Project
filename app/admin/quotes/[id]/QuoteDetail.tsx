"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBlueprint } from "@/components/BlueprintProvider";
import Container from "@/components/Container";
import Field, { Select, inputClass } from "@/components/FormField";
import StatusPill from "@/components/StatusPill";
import { slotLabel } from "@/lib/availability";
import { CURRENCY, IN_PERSON_DELIVERY_ID } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import { useRequestDetail } from "@/lib/admin-requests";
import {
  STATUSES,
  STATUS_LABELS,
  blockerLabels,
  formatDate,
  getQuote,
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

/** Consultant notes: saved to the database a moment after typing stops, and when leaving the box or page. */
function NotesField({
  initial,
  onSave,
}: {
  initial: string;
  onSave: (notes: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState(initial);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const latest = useRef(initial);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });

  async function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    setSaveState("saving");
    const ok = await save.current(latest.current);
    if (!ok) dirty.current = true;
    setSaveState(ok ? "saved" : "error");
  }

  // Save anything still waiting when the consultant leaves the page.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (dirty.current) void save.current(latest.current);
    },
    [],
  );

  return (
    <Field id="consultant-notes" label="Consultant notes">
      <textarea
        id="consultant-notes"
        rows={5}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          latest.current = e.target.value;
          dirty.current = true;
          setSaveState("idle");
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(flush, 800);
        }}
        onBlur={flush}
        className={inputClass}
      />
      <p className="mt-2 text-sm text-stone" aria-live="polite">
        {saveState === "saving" && "Saving…"}
        {saveState === "saved" && "Saved"}
        {saveState === "error" && "Couldn't save the notes. Check your connection and try again."}
      </p>
    </Field>
  );
}

export default function QuoteDetail({ id }: { id: string }) {
  const blueprint = useBlueprint();
  const { state, request, saveError, setStatus, toggleAddOn, saveNotes } = useRequestDetail(id);

  const back = (
    <Link href="/admin/quotes" className={linkClass}>
      Back to all requests
    </Link>
  );

  if (state === "loading") return null;

  if (state === "error") {
    return (
      <Container className="py-8 sm:py-12">
        <h1 className="text-3xl font-bold text-ink">We couldn&apos;t load this request</h1>
        <p className="mt-3 text-ink">Refresh the page to try again.</p>
        <p className="mt-6">{back}</p>
      </Container>
    );
  }

  if (state === "not-found" || !request) {
    return (
      <Container className="py-8 sm:py-12">
        <h1 className="text-3xl font-bold text-ink">Request not found</h1>
        <p className="mt-3 text-ink">It may have been removed, or the link may be wrong.</p>
        <p className="mt-6">{back}</p>
      </Container>
    );
  }

  const quote = getQuote(blueprint, request);
  const pains = request.pains.map((painId) => {
    const label = painLabels(blueprint, [painId])[0];
    return painId === "other" && request.painOther ? `${label}: ${request.painOther}` : label;
  });
  const blockers = request.blockers.map((blockerId) => {
    const label = blockerLabels([blockerId])[0];
    return blockerId === "other" && request.blockerOther ? `${label}: ${request.blockerOther}` : label;
  });

  // Add-ons the consultant can still apply, plus any already applied (even if since switched off).
  const available = request.tier ? blueprint.availableAddOns(request.tier) : [];
  const addOnRows = [
    ...available.map((a) => ({ id: a.id, label: a.label, price: a.price })),
    ...request.addOns
      .filter((a) => !available.some((x) => x.id === a.id))
      .map((a) => ({
        id: a.id,
        label: blueprint.catalog.addOns.find((x) => x.id === a.id)?.label ?? a.id,
        price: a.price,
      })),
  ];
  const recommendedName =
    request.recommendedTier && request.recommendedTier !== request.tier
      ? (blueprint.getTier(request.recommendedTier)?.name ?? request.recommendedTier)
      : null;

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
              {request.type === "expert" ? (
                <Row label="Message">{request.message || "Nothing added"}</Row>
              ) : (
                <>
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
                  <Row label="Held back by">
                    {blockers.length > 0 ? blockers.join(", ") : "Not given"}
                  </Row>
                  <Row label="Hands-on">{handsOnLabel(request.handsOn)}</Row>
                  <Row label="AI use today">{request.aiUse || "Not given"}</Row>
                  <Row label="3-month success">{request.success || "Nothing added"}</Row>
                  <Row label="Tried before">{request.tried || "Nothing added"}</Row>
                  <Row label="Delivery">
                    {request.delivery ? blueprint.deliveryLabel(request.delivery) : "Not chosen"}
                  </Row>
                  {request.delivery === IN_PERSON_DELIVERY_ID && (
                    <Row label="Training date">
                      {slotLabel(request.slotDay, request.slotPart) ||
                        "None picked. A consultant needs to confirm a date."}
                    </Row>
                  )}
                  {recommendedName && <Row label="Recommended">{recommendedName}</Row>}
                </>
              )}
            </dl>
          </section>

          {request.aiTier && (
            <section
              aria-labelledby="ai-heading"
              className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
            >
              <h2 id="ai-heading" className="text-xl font-bold text-ink">
                AI recommendation
              </h2>
              <p className="mt-3 font-bold text-ink">
                Proposed: {blueprint.getTier(request.aiTier)?.name ?? request.aiTier}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-ink">{request.aiRationale}</p>
              <dl className="mt-4 space-y-2 border-t border-stone/25 pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Rules-based recommendation</dt>
                  <dd className="text-ink">
                    {request.recommendedTier
                      ? (blueprint.getTier(request.recommendedTier)?.name ?? request.recommendedTier)
                      : "None"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Package the client chose</dt>
                  <dd className="text-ink">
                    {request.tier ? (blueprint.getTier(request.tier)?.name ?? request.tier) : "None"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-stone">
                Written by AI from the client&apos;s answers and shown to them. Not checked by a person. The price
                comes from the package they chose, never from this.
              </p>
            </section>
          )}

          <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
            <NotesField
              key={request.id}
              initial={request.consultantNotes}
              onSave={saveNotes}
            />
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
            <Field id="status" label="Status">
              <Select
                id="status"
                value={request.status}
                onChange={(e) => setStatus(e.target.value as RequestStatus)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </Field>
            {saveError && (
              <p role="alert" className="mt-3 text-sm text-ink">
                That change didn&apos;t save. Check your connection and try again.
              </p>
            )}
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
                    {addOnRows.map((addOn) => (
                      <label
                        key={addOn.id}
                        className="flex cursor-pointer items-start gap-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-navy"
                      >
                        <input
                          type="checkbox"
                          checked={request.addOns.some((a) => a.id === addOn.id)}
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
                      <dt className="text-ink">{quote.tierName} package</dt>
                      <dd className="font-bold text-ink">{formatPrice(quote.base)}</dd>
                    </div>
                    {quote.seatFee > 0 && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-ink">Extra people</dt>
                        <dd className="font-bold text-ink">+{formatPrice(quote.seatFee)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink">Delivery: {quote.deliveryLabel}</dt>
                      <dd className="font-bold text-ink">
                        {quote.deliveryQuotedSeparately
                          ? "Quoted by you"
                          : quote.delivery === 0
                            ? "Included"
                            : `+${formatPrice(quote.delivery)}`}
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
