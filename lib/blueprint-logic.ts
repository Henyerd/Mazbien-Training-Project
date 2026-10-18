// Recommendation and pricing logic. Data comes from blueprint-data.ts.

import {
  ADD_ONS,
  COPY,
  DELIVERY_OPTIONS,
  HANDS_ON_OPTIONS,
  INCLUDED_HEADCOUNT,
  PAINS,
  TIERS,
  type Pain,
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

/** Selected pains that a package can fix (everything except the expert and "something else" pains). */
function packagePains(painIds: string[]): Pain[] {
  return PAINS.filter((p) => painIds.includes(p.id) && p.tier !== null);
}

/** Does this tier (including every tier below it) fix the pain? */
export function tierCoversPain(tierId: TierId, pain: Pain): boolean {
  return pain.tier !== null && tierRank(pain.tier) <= tierRank(tierId);
}

export interface Recommendation {
  /** Highest package needed by any pain or by the hands-on answer, or null if nothing to match yet. */
  tier: Tier | null;
  needsExpert: boolean;
  /** Lines such as "Producing video content → AI Video Creation (Silver)". */
  reasons: string[];
  /** e.g. "Silver covers all 3 of the areas you picked." */
  summary: string | null;
}

/**
 * The package is the highest one needed by either the selected pains or the
 * hands-on answer. The same answers always give the same package.
 */
export function recommend(painIds: string[], handsOn: string = ""): Recommendation {
  const pains = packagePains(painIds);
  const needsExpert = painIds.includes("expert");
  const handsOnOption = HANDS_ON_OPTIONS.find((o) => o.id === handsOn) ?? null;

  const ranks = [
    ...pains.map((p) => tierRank(p.tier as TierId)),
    ...(handsOnOption ? [tierRank(handsOnOption.id)] : []),
  ];
  if (ranks.length === 0) {
    return { tier: null, needsExpert, reasons: [], summary: null };
  }
  const tier = TIERS[Math.max(...ranks)];

  const reasons = pains.map(
    (p) => `${p.label} → ${p.inclusion} (${getTier(p.tier as TierId).name})`,
  );

  const painsRank = pains.length > 0 ? Math.max(...pains.map((p) => tierRank(p.tier as TierId))) : -1;
  const raisedByHandsOn = handsOnOption !== null && tierRank(handsOnOption.id) > painsRank;
  if (handsOnOption && raisedByHandsOn) {
    reasons.push(
      pains.length > 0
        ? `Your pains fit ${TIERS[painsRank].name}, but you want to ${handsOnOption.phrase}, which is in ${tier.name}.`
        : `You want to ${handsOnOption.phrase}, which is in ${tier.name}.`,
    );
  }

  let summary: string;
  if (pains.length === 0) {
    summary = `${tier.name} fits how hands-on you want the training to be.`;
  } else if (pains.length === 1) {
    summary = `${tier.name} covers the area you picked.`;
  } else if (pains.length === 2) {
    summary = `${tier.name} covers both of the areas you picked.`;
  } else {
    summary = `${tier.name} covers all ${pains.length} of the areas you picked.`;
  }

  return { tier, needsExpert, reasons, summary };
}

/** Selected pains that the given tier does not cover. */
export function uncoveredPains(tierId: TierId, painIds: string[]): Pain[] {
  return packagePains(painIds).filter((p) => !tierCoversPain(tierId, p));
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
