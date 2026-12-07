"use client";

// A client's own request, in full: the answers they gave, the quote at the time
// they sent it, and the AI's explanation if they saw one. Read-only; only a
// consultant can change a request. The data comes from GET /api/my-requests/:id,
// which never sends consultant notes.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { useBlueprint } from "@/components/BlueprintProvider";
import StatusPill from "@/components/StatusPill";
import { slotLabel } from "@/lib/availability";
import { CURRENCY, IN_PERSON_DELIVERY_ID } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";
import {
  blockerLabels,
  formatDate,
  getQuote,
  handsOnLabel,
  painLabels,
  requestTitle,
  requestTypeLabel,
  type QuoteRequest,
} from "@/lib/requests";

const linkClass =
  "font-bold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy";

type State = "loading" | "ready" | "not-found" | "error";

/** What each status means for the client, in plain words. */
const STATUS_NOTE: Record<string, string> = {
  new: "We have your request. A consultant will be in touch to confirm the details.",
  contacted: "A consultant has reached out about this request.",
  confirmed: "This training is confirmed. A consultant will arrange the final details with you.",
  lost: "This request is closed. Start a new plan whenever you're ready.",
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-stone">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function Money({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-stone">{label}</dt>
      <dd className="text-ink">
        {formatPrice(amount)} {CURRENCY}
      </dd>
    </div>
  );
}

export default function RequestDetail({ id }: { id: string }) {
  const blueprint = useBlueprint();
  const { user, loading } = useAuth();
  const [state, setState] = useState<State>("loading");
  const [request, setRequest] = useState<QuoteRequest | null>(null);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetch(`/api/my-requests/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 404) {
          setState("not-found");
          return;
        }
        if (!res.ok) throw new Error(`/api/my-requests/${id} failed: ${res.status}`);
        setRequest((await res.json()) as QuoteRequest);
        setState("ready");
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [id, userId]);

  const back = (
    <Link href="/my-requests" className={linkClass}>
      Back to my requests
    </Link>
  );

  if (!loading && !user) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Your request</h1>
        <p className="mt-4 text-lg text-ink">Sign in to see this request.</p>
        <div className="mt-6">
          <Button href={`/login?next=${encodeURIComponent(`/my-requests/${id}`)}`}>Sign in</Button>
        </div>
      </Container>
    );
  }

  if (loading || state === "loading") {
    return (
      <Container className="py-10 sm:py-14">
        <p className="text-lg text-ink" role="status">
          Loading…
        </p>
      </Container>
    );
  }

  if (state === "not-found" || !request) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Request not found</h1>
        <p className="mt-4 text-lg text-ink">
          We couldn&apos;t find that request on your account. It may belong to a different email
          address you used earlier.
        </p>
        <p className="mt-6">{back}</p>
      </Container>
    );
  }

  if (state === "error") {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">We couldn&apos;t load this request</h1>
        <p className="mt-4 text-lg text-ink">Refresh the page to try again.</p>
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

  return (
    <Container className="py-10 sm:py-14">
      <p>{back}</p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">{requestTitle(request)}</h1>
        <StatusPill status={request.status} />
      </div>
      <p className="mt-2 text-stone">
        {requestTypeLabel(request)} · sent {formatDate(request.createdAt)}
      </p>
      <p className="mt-4 max-w-2xl text-ink">{STATUS_NOTE[request.status]}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section
          aria-labelledby="answers-heading"
          className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
        >
          <h2 id="answers-heading" className="text-xl font-bold text-ink">
            What you told us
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
              <Row label="Your message">{request.message || "Nothing added"}</Row>
            ) : (
              <>
                <Row label="Team">{request.team || "Not given"}</Row>
                <Row label="People to train">{request.headcount ?? "Not given"}</Row>
                <Row label="What's slowing you down">
                  {pains.length > 0 ? (
                    <ul className="space-y-1">
                      {pains.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  ) : (
                    "None picked"
                  )}
                </Row>
                <Row label="Held back by">
                  {blockers.length > 0 ? blockers.join(", ") : "Not given"}
                </Row>
                <Row label="Hands-on level">{handsOnLabel(request.handsOn)}</Row>
                <Row label="AI use today">{request.aiUse || "Not given"}</Row>
                <Row label="Success in 3 months">{request.success || "Nothing added"}</Row>
                <Row label="Tried before">{request.tried || "Nothing added"}</Row>
                <Row label="Delivery">
                  {request.delivery ? blueprint.deliveryLabel(request.delivery) : "Not chosen"}
                </Row>
                {request.delivery === IN_PERSON_DELIVERY_ID && (
                  <Row label="Training date">
                    {slotLabel(request.slotDay, request.slotPart) ||
                      "Not set yet. A consultant will confirm a date with you."}
                  </Row>
                )}
              </>
            )}
          </dl>
        </section>

        <div className="space-y-6">
          {quote ? (
            <section
              aria-labelledby="quote-heading"
              className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
            >
              <h2 id="quote-heading" className="text-xl font-bold text-ink">
                Your quote
              </h2>
              <p className="mt-2 text-lg font-bold text-ink">{quote.tierName}</p>
              <dl className="mt-4 space-y-2 border-t border-stone/25 pt-4 text-sm">
                <Money label="Package" amount={quote.base} />
                {quote.seatFee > 0 && <Money label="Extra people" amount={quote.seatFee} />}
                {quote.deliveryQuotedSeparately ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone">{quote.deliveryLabel}</dt>
                    <dd className="text-ink">Quoted by a consultant</dd>
                  </div>
                ) : (
                  <Money label={quote.deliveryLabel} amount={quote.delivery} />
                )}
                {quote.addOns.map((addOn) => (
                  <Money key={addOn.id} label={addOn.label} amount={addOn.price} />
                ))}
                <div className="flex justify-between gap-4 border-t border-stone/25 pt-2 font-bold">
                  <dt className="text-ink">Starting total</dt>
                  <dd className="text-ink">
                    {formatPrice(quote.total)} {CURRENCY}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-stone">
                A starting estimate from your answers. A consultant confirms your final quote.
              </p>
            </section>
          ) : (
            <section className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-xl font-bold text-ink">Your quote</h2>
              <p className="mt-3 text-ink">
                A consultant is building this plan for you, so there&apos;s no price here yet.
              </p>
            </section>
          )}

          {request.aiTier && (
            <section
              aria-labelledby="ai-heading"
              className="rounded-2xl bg-white p-6 shadow-card sm:p-8"
            >
              <h2 id="ai-heading" className="text-xl font-bold text-ink">
                Why this package
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-ink">{request.aiRationale}</p>
              <p className="mt-4 text-sm text-stone">
                Written by AI from your answers. It doesn&apos;t set your price.
              </p>
            </section>
          )}
        </div>
      </div>
    </Container>
  );
}
