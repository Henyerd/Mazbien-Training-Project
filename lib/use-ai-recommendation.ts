"use client";

// Asks our own /api/ai-recommendation route for an AI-written package proposal,
// once per set of answers, for signed-in clients who wrote free text. The
// browser never talks to Anthropic: the route does that, on the server.
//
// Anything but a good proposal (not signed in, the route says no, a failure, or
// no answer within 8 seconds) leaves the page on the rules-based recommendation.

import { useEffect, useMemo, useState } from "react";
import { useIntake } from "@/app/(client)/intake-context";
import { useAuth } from "@/components/AuthProvider";
import { aiKey, buildAiInputs, hasAiText, pickedExpertPain } from "@/lib/ai-inputs";
import { createClient } from "@/utils/supabase/client";

/** How long the page waits before giving up and showing the rules-based recommendation. */
const WAIT_MS = 8000;

export type AiState =
  | { status: "idle" | "loading" | "none" | "failed" }
  | { status: "ready"; tier: string; rationale: string };

export function useAiRecommendation(): AiState & { eligible: boolean; couldOffer: boolean } {
  const { user, loading } = useAuth();
  const { intake, update } = useIntake();

  const inputs = useMemo(
    () => buildAiInputs(intake),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only these answers feed it
    [intake.pains, intake.handsOn, intake.painOther, intake.success, intake.tried],
  );
  const key = aiKey(inputs);

  // Worth asking at all: free text to read, and not the expert path (which the rules decide).
  const couldOffer = hasAiText(inputs) && !pickedExpertPain(inputs);
  const eligible = couldOffer && !loading && !!user;
  const stored = intake.aiKey === key;
  const [failedKey, setFailedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!eligible || stored || failedKey === key) return;
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WAIT_MS);

    (async () => {
      try {
        // Make sure the session is fresh: this refreshes an expired one into the cookies the route reads.
        await createClient().auth.getSession();
        const response = await fetch("/api/ai-recommendation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ inputs }),
          signal: controller.signal,
        });
        const body = (await response.json().catch(() => null)) as
          | { status?: string; tier?: unknown; rationale?: unknown }
          | null;
        if (cancelled) return;
        if (response.ok && body?.status === "ok" && typeof body.tier === "string" && typeof body.rationale === "string") {
          update({ aiKey: key, aiTier: body.tier, aiRationale: body.rationale });
        } else if (response.ok && (body?.status === "none" || body?.status === "skipped")) {
          // Asked, and nothing to show: remember that so this page doesn't ask again.
          update({ aiKey: key, aiTier: "", aiRationale: "" });
        } else {
          setFailedKey(key);
        }
      } catch {
        if (!cancelled) setFailedKey(key);
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [eligible, stored, failedKey, key, inputs, update]);

  let state: AiState;
  if (!eligible) state = { status: "idle" };
  else if (stored) state = intake.aiTier ? { status: "ready", tier: intake.aiTier, rationale: intake.aiRationale } : { status: "none" };
  else if (failedKey === key) state = { status: "failed" };
  else state = { status: "loading" };
  return { ...state, eligible, couldOffer };
}
