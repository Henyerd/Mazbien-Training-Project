// The logic behind POST /api/ai-recommendation, with everything that touches
// the outside world (the session, the database, the model) passed in, so it can
// be tested with fakes and so the route file stays tiny. Server only: imported
// by the route, never by browser code.
//
// What it guarantees, in code:
//  - the visitor must be signed in
//  - the expert path never goes to the model
//  - the proposed package is a real, active one, and never below what the
//    selected pains need (lib/ai-validate.ts)
//  - the explanation contains no money words and no numbers the client didn't write
//  - nothing about price reaches the model (lib/ai-prompt.ts), and nothing the
//    model says reaches a price
// Anything else that goes wrong ends as "no AI recommendation": the page shows
// the rules-based one, and the full error is logged here.

import { createHash } from "node:crypto";
import { aiKey, buildAiInputs, clientText, hasAiText, pickedExpertPain, AI_TEXT_CAP, type AiInputs } from "./ai-inputs";
import { buildPrompt, type AiPrompt } from "./ai-prompt";
import { validateProposal, type Proposal } from "./ai-validate";
import type { Catalog } from "./blueprint-data";
import { createBlueprint } from "./blueprint-logic";
import { describeError } from "./safe-error";

export type AiStatus = "ok" | "none" | "skipped" | "unauthenticated" | "limited" | "invalid" | "unavailable";

export interface AiResponse {
  status: AiStatus;
  tier?: string;
  rationale?: string;
}

export interface StoredProposal {
  tier: string | null;
  rationale: string | null;
}

export interface AiDeps {
  getUser: () => Promise<{ id: string } | null>;
  getCatalog: () => Promise<Catalog>;
  loadProposal: (userId: string, hash: string) => Promise<StoredProposal | null>;
  countSince: (userId: string, sinceIso: string) => Promise<number>;
  saveProposal: (userId: string, hash: string, proposal: Proposal | null) => Promise<void>;
  callModel: (prompt: AiPrompt) => Promise<unknown>;
  now?: () => Date;
  log?: (message: string, details: Record<string, unknown>) => void;
  /** Longest to wait for the model. Default 10 seconds. */
  timeoutMs?: number;
  /** New proposals one person can have in 24 hours. Default 10. */
  dailyLimit?: number;
  /** Kill switch: false makes every request "skipped". */
  enabled?: boolean;
}

const defaultLog = (message: string, details: Record<string, unknown>) => console.error(message, details);

function reply(body: AiResponse, status = 200): Response {
  // Per person and per answers: never cached by a shared cache.
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
}

function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`The model took longer than ${ms} ms`)), ms);
  });
  return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}

/** Reads and checks the request body. Returns null if anything about it is off. */
function parseInputs(body: unknown, catalog: Catalog): AiInputs | null {
  const raw = (body as { inputs?: unknown } | null)?.inputs as Record<string, unknown> | undefined;
  if (!raw || typeof raw !== "object") return null;
  const { pains, handsOn, painOther, success, tried } = raw;
  if (!Array.isArray(pains) || pains.length < 1 || pains.length > 3) return null;
  if (!pains.every((p) => typeof p === "string")) return null;
  if (typeof handsOn !== "string" || ![painOther, success, tried].every((t) => typeof t === "string")) return null;
  if ([painOther, success, tried].some((t) => (t as string).length > AI_TEXT_CAP)) return null;
  const ids = new Set(catalog.pains.map((p) => p.id));
  if (!pains.every((p) => ids.has(p))) return null;
  if (!catalog.tiers.some((t) => t.id === handsOn)) return null;
  return buildAiInputs({ pains, handsOn, painOther: painOther as string, success: success as string, tried: tried as string });
}

export function createAiHandler(deps: AiDeps): (request: Request) => Promise<Response> {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? defaultLog;
  const timeoutMs = deps.timeoutMs ?? 10_000;
  const dailyLimit = deps.dailyLimit ?? 10;
  const enabled = deps.enabled ?? true;

  return async function POST(request: Request): Promise<Response> {
    try {
      if (!enabled) return reply({ status: "skipped" });

      const user = await deps.getUser();
      if (!user) return reply({ status: "unauthenticated" }, 401);

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return reply({ status: "invalid" }, 400);
      }

      const catalog = await deps.getCatalog();
      const inputs = parseInputs(body, catalog);
      if (!inputs) return reply({ status: "invalid" }, 400);

      // The expert route is decided by the rules, never by the model; and with no free text there is nothing to add.
      if (pickedExpertPain(inputs) || !hasAiText(inputs)) return reply({ status: "skipped" });

      const blueprint = createBlueprint(catalog);
      const floor = blueprint.recommend(inputs.pains, inputs.handsOn).tier;
      if (!floor) return reply({ status: "skipped" });

      const ctx = {
        tiers: catalog.tiers.map((t) => ({ id: t.id, name: t.name })),
        floorId: floor.id,
        clientText: clientText(inputs),
      };
      const hash = createHash("sha256").update(aiKey(inputs)).digest("hex");

      // The same answers from the same person get the same result, without another model call.
      const stored = await deps.loadProposal(user.id, hash);
      if (stored) {
        if (stored.tier === null) return reply({ status: "none" });
        const again = validateProposal({ tier: stored.tier, rationale: stored.rationale }, ctx);
        return again.ok
          ? reply({ status: "ok", tier: again.proposal.tier, rationale: again.proposal.rationale })
          : reply({ status: "none" });
      }

      const since = new Date(now().getTime() - 24 * 3600 * 1000).toISOString();
      if ((await deps.countSince(user.id, since)) >= dailyLimit) return reply({ status: "limited" }, 429);

      const prompt = buildPrompt(catalog, inputs, floor.id);
      const raw = await withDeadline(deps.callModel(prompt), timeoutMs);
      const checked = validateProposal(raw, ctx);

      // Remember the outcome, good or not, so the same answers are never paid for twice. A failure
      // to remember it must not lose the answer.
      await deps.saveProposal(user.id, hash, checked.ok ? checked.proposal : null).catch((error: unknown) => {
        log("[ai] could not store the proposal", describeError(error));
      });

      if (!checked.ok) {
        log("[ai] the model's answer was rejected; showing the rules-based recommendation", {
          reason: checked.reason,
          // What the model returned, for diagnosis: its own words only, never the client's.
          answer: JSON.stringify(raw)?.slice(0, 1200),
        });
        return reply({ status: "none" });
      }
      return reply({ status: "ok", tier: checked.proposal.tier, rationale: checked.proposal.rationale });
    } catch (error) {
      log("[ai] could not get a recommendation; the page will show the rules-based one", describeError(error));
      return reply({ status: "unavailable" }, 503);
    }
  };
}
