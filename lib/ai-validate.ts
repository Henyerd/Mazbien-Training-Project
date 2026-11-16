// The rules the AI's answer must pass before anything is shown or saved.
// These live in code, not in the prompt: the prompt asks nicely, this checks.
// Anything that fails means "no AI recommendation", and the page shows the
// rules-based one instead.

export interface TierInfo {
  id: string;
  name: string;
}

export interface Proposal {
  tier: string;
  rationale: string;
}

export type Validation = { ok: true; proposal: Proposal } | { ok: false; reason: string };

export const RATIONALE_MIN = 40;
export const RATIONALE_MAX = 700;

// Words that mean the model is talking about money. Prices come from pricing_rules, never from the model.
const MONEY = /[$€£¥]|\b(cad|usd|dollars?|cents?|prices?|priced|pricing|costs?|costing|fees?|discounts?|per[ -](person|seat|head)|each seat)\b/i;

/**
 * Checks the model's raw answer.
 * - `tiers` are the real, active packages, lowest first (the position is the rank).
 * - `floorId` is the package the rules-based recommendation gives: the AI may
 *   go higher, never lower (a lower one would leave picked pains uncovered).
 * - `clientText` is everything the client wrote: the only place a number may come from.
 */
export function validateProposal(
  raw: unknown,
  ctx: { tiers: TierInfo[]; floorId: string; clientText: string },
): Validation {
  const fail = (reason: string): Validation => ({ ok: false, reason });

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return fail("not an object");
  const { tier, rationale } = raw as Record<string, unknown>;
  if (typeof tier !== "string" || typeof rationale !== "string") return fail("tier or rationale is not a string");

  const rank = (id: string) => ctx.tiers.findIndex((t) => t.id === id);
  const tierRank = rank(tier);
  if (tierRank === -1) return fail(`unknown tier "${tier.slice(0, 40)}"`);
  const floorRank = rank(ctx.floorId);
  if (floorRank === -1) return fail("no rules-based tier to compare with");
  if (tierRank < floorRank) return fail("below the tier the selected pains need");

  const text = rationale.trim();
  if (text.length < RATIONALE_MIN) return fail("rationale too short");
  if (text.length > RATIONALE_MAX) return fail("rationale too long");
  if (/[<>`]|https?:|www\.|\]\(|^\s*[-*#]/m.test(text)) return fail("rationale has markup or a link");
  if (MONEY.test(text)) return fail("rationale talks about money");

  // Any number in the rationale must be one the client wrote themselves, as a whole number:
  // "12" is not allowed just because the client wrote "120".
  const wholeNumbers = (s: string) => (s.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, "")).filter(Boolean);
  const allowed = new Set(wholeNumbers(ctx.clientText));
  for (const bare of wholeNumbers(text)) {
    if (!allowed.has(bare)) return fail(`rationale has a number the client didn't write (${bare})`);
  }

  // It must not point at a higher package than the one proposed (that would contradict the proposal).
  for (const t of ctx.tiers) {
    if (rank(t.id) > tierRank && new RegExp(`\\b${t.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text)) {
      return fail(`rationale mentions a higher package (${t.name})`);
    }
  }

  return { ok: true, proposal: { tier, rationale: text } };
}
