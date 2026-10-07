// Recommendation and pricing logic. Data comes from blueprint-data.ts.

import {
  ADD_ONS,
  COPY,
  DELIVERY_OPTIONS,
  GOALS,
  INCLUDED_HEADCOUNT,
  TIERS,
  type Goal,
  type Tier,
  type TierId,
} from "./blueprint-data";

const tierRank = (id: TierId) => TIERS.findIndex((t) => t.id === id);

export function getTier(id: TierId): Tier {
  return TIERS[tierRank(id)];
}

export function formatPrice(amount: number): string {
  return `$${amount.toLocaleString("en-CA")}`;
}

/** Everything a tier includes: its own inclusions plus those of every tier below it. */
export function getAllInclusions(tierId: TierId): string[] {
  return TIERS.slice(0, tierRank(tierId) + 1).flatMap((t) => t.inclusions);
}

/** Add-ons a consultant can still apply: those the tier doesn't already include. */
export function availableAddOns(tierId: TierId) {
  const included = getAllInclusions(tierId);
  return ADD_ONS.filter((a) => a.inclusion === null || !included.includes(a.inclusion));
}

/** Selected goals that a package can cover (everything except `advanced`). */
function packageGoals(goalIds: string[]): Goal[] {
  return GOALS.filter((g) => goalIds.includes(g.id) && g.tier !== "expert");
}

/** Does this tier (including every tier below it) cover the goal? */
export function tierCoversGoal(tierId: TierId, goal: Goal): boolean {
  return goal.tier !== "expert" && tierRank(goal.tier) <= tierRank(tierId);
}

export interface Recommendation {
  /** Lowest tier covering every selected goal, or null if nothing to match yet. */
  tier: Tier | null;
  needsExpert: boolean;
  /** One line per selected goal, e.g. "Create videos with AI → covered by AI Video Creation (Silver)". */
  reasons: string[];
  /** e.g. "Silver covers all 3 of your goals." */
  summary: string | null;
}

export function recommend(goalIds: string[]): Recommendation {
  const goals = packageGoals(goalIds);
  const needsExpert = goalIds.includes("advanced");

  if (goals.length === 0) {
    return { tier: null, needsExpert, reasons: [], summary: null };
  }

  const topRank = Math.max(...goals.map((g) => tierRank(g.tier as TierId)));
  const tier = TIERS[topRank];

  const reasons = goals.map(
    (g) => `${g.label} → covered by ${g.inclusion} (${getTier(g.tier as TierId).name})`,
  );
  const summary =
    goals.length === 1
      ? `${tier.name} covers your goal.`
      : `${tier.name} covers all ${goals.length} of your goals.`;

  return { tier, needsExpert, reasons, summary };
}

/** Selected goals that the given tier does not cover. */
export function uncoveredGoals(tierId: TierId, goalIds: string[]): Goal[] {
  return packageGoals(goalIds).filter((g) => !tierCoversGoal(tierId, g));
}

export interface PriceBreakdown {
  base: number;
  delivery: number;
  total: number;
  headcountNote: string | null;
  addOnsNote: string;
}

export function calculatePrice(
  tierId: TierId,
  deliveryId: string,
  headcount: number,
): PriceBreakdown {
  const base = getTier(tierId).basePrice;
  const delivery = DELIVERY_OPTIONS.find((d) => d.id === deliveryId)?.fee ?? 0;
  return {
    base,
    delivery,
    total: base + delivery,
    headcountNote: headcount > INCLUDED_HEADCOUNT ? COPY.headcountNote : null,
    addOnsNote: COPY.addOnsNote,
  };
}
