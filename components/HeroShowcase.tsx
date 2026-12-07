"use client";

// The moving panel beside the headline on the home page. It cycles through one
// example per package: a couple of problems a team actually picked, and the
// package and starting price those answers lead to. Everything in it comes from
// the live catalog, so it can never show a package or price the site doesn't sell.
//
// It pauses while the pointer or keyboard focus is inside it, and it doesn't
// move at all for anyone who has asked their device to reduce motion.

import { useEffect, useRef, useState } from "react";
import { useBlueprint } from "./BlueprintProvider";
import { CURRENCY, type Tier } from "@/lib/blueprint-data";
import { formatPrice } from "@/lib/blueprint-logic";

const EVERY_MS = 4500;

interface Example {
  tier: Tier;
  pains: string[];
}

function QuoteMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-coral" fill="currentColor">
      <path d="M9.5 5.5C6.4 7 4.5 9.6 4.5 13v5.5h6.4V13H7.8c0-2.3 1-3.9 2.9-4.9l-1.2-2.6Zm9.6 0C16 7 14.1 9.6 14.1 13v5.5h6.4V13h-3.1c0-2.3 1-3.9 2.9-4.9l-1.2-2.6Z" />
    </svg>
  );
}

export default function HeroShowcase() {
  const { catalog } = useBlueprint();

  const examples: Example[] = catalog.tiers
    .map((tier) => ({
      tier,
      pains: catalog.pains.filter((p) => p.tier === tier.id).slice(0, 2).map((p) => p.label),
    }))
    .filter((e) => e.pains.length > 0);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const stillRef = useRef(false);

  useEffect(() => {
    stillRef.current =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  }, []);

  useEffect(() => {
    if (paused || stillRef.current || examples.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % examples.length), EVERY_MS);
    return () => clearInterval(timer);
  }, [paused, examples.length]);

  if (examples.length === 0) return null;
  const current = examples[Math.min(index, examples.length - 1)];

  return (
    <div
      className="w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <p className="text-sm font-bold uppercase tracking-wide text-stone">What a plan looks like</p>

        <div key={current.tier.id} className="mt-5 animate-[fadeIn_400ms_ease-out]">
          <p className="text-sm text-stone">A team told us:</p>
          <ul className="mt-3 space-y-2">
            {current.pains.map((pain) => (
              <li key={pain} className="flex items-start gap-2 rounded-xl bg-paper px-3 py-2 text-ink">
                <QuoteMark />
                <span>{pain}</span>
              </li>
            ))}
          </ul>

          <div aria-hidden="true" className="mt-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-stone/25" />
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-navy" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
            <span className="h-px flex-1 bg-stone/25" />
          </div>

          <p className="mt-5 text-sm text-stone">So we recommend:</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-bold text-ink">{current.tier.name}</span>
            <span className="text-2xl font-bold text-navy">
              {formatPrice(current.tier.basePrice)}
            </span>
            <span className="text-sm text-stone">{CURRENCY} starting</span>
          </p>
          <p className="mt-1 text-sm text-stone">
            {current.tier.lengthDays === 1 ? "1 day" : `${current.tier.lengthDays} days`} · covers up
            to {current.tier.includedSeats} people
          </p>
        </div>

        {examples.length > 1 && (
          <div className="mt-6 flex items-center gap-2">
            {examples.map((example, i) => (
              <button
                key={example.tier.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show the ${example.tier.name} example`}
                aria-current={i === index}
                className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                  i === index ? "w-7 bg-navy" : "w-2.5 bg-stone/30 hover:bg-stone/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
