// Recommendation and pricing logic. The data (packages, pains, add-ons,
// delivery options) comes from the database as a Catalog; createBlueprint
// binds the logic to one. Components get it from useBlueprint().

import {
  COPY,
  HANDS_ON_OPTIONS,
  IN_PERSON_DELIVERY_ID,
  type Catalog,
  type Pain,
  type Tier,
  type TierId,
} from "./blueprint-data";

export function formatPrice(amount: number): string {
  return `$${amount.toLocaleString("en-CA")}`;
}

/** Whole cents, so sums of prices never show floating-point leftovers. */
const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

/** People above what the package's base price covers. */
export function extraSeats(tier: Tier, headcount: number): number {
  return Math.max(0, headcount - tier.includedSeats);
}

/** "Includes up to 5 people. 3 extra people at $27 each.", or null when the headcount fits. */
export function headcountNote(tier: Tier, headcount: number): string | null {
  const extra = extraSeats(tier, headcount);
  if (extra === 0) return null;
  return `Includes up to ${tier.includedSeats} people. ${extra} extra ${extra === 1 ? "person" : "people"} at ${formatPrice(tier.perSeatAbove)} each.`;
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

export interface PriceBreakdown {
  base: number;
  /** How many people are above what the base price covers. */
  extraSeats: number;
  /** extraSeats times the package's per-person price. */
  seatFee: number;
  delivery: number;
  total: number;
  headcountNote: string | null;
  addOnsNote: string;
}

export function createBlueprint(catalog: Catalog) {
  const { tiers, pains, addOns, deliveryOptions } = catalog;

  // Packages are listed lowest first, so the position is the rank.
  const tierRank = (id: TierId) => tiers.findIndex((t) => t.id === id);

  function getTier(id: TierId): Tier | null {
    return tiers[tierRank(id)] ?? null;
  }

  /** Everything a tier includes: its own inclusions plus those of every tier below it. */
  function getAllInclusions(tierId: TierId): string[] {
    return tiers.slice(0, tierRank(tierId) + 1).flatMap((t) => t.inclusions);
  }

  /** Add-ons a consultant can still apply: those the tier (or one below it) doesn't already include. */
  function availableAddOns(tierId: TierId) {
    return addOns.filter(
      (a) => a.includedInTier === null || tierRank(a.includedInTier) > tierRank(tierId),
    );
  }

  /** Selected pains that a package can fix (everything except the expert and "something else" pains). */
  function packagePains(painIds: string[]): Pain[] {
    return pains.filter((p) => painIds.includes(p.id) && p.tier !== null);
  }

  /** Does this tier (including every tier below it) fix the pain? */
  function tierCoversPain(tierId: TierId, pain: Pain): boolean {
    return pain.tier !== null && tierRank(pain.tier) <= tierRank(tierId);
  }

  /**
   * The package is the highest one needed by either the selected pains or the
   * hands-on answer. The same answers always give the same package.
   */
  function recommend(painIds: string[], handsOn: string = ""): Recommendation {
    const selected = packagePains(painIds);
    const needsExpert = painIds.includes("expert");
    const handsOnOption =
      HANDS_ON_OPTIONS.find((o) => o.id === handsOn && tierRank(o.id) >= 0) ?? null;

    const ranks = [
      ...selected.map((p) => tierRank(p.tier as TierId)),
      ...(handsOnOption ? [tierRank(handsOnOption.id)] : []),
    ];
    if (ranks.length === 0) {
      return { tier: null, needsExpert, reasons: [], summary: null };
    }
    const tier = tiers[Math.max(...ranks)];

    const reasons = selected.map(
      (p) => `${p.label} → ${p.inclusion} (${getTier(p.tier as TierId)?.name})`,
    );

    const painsRank =
      selected.length > 0 ? Math.max(...selected.map((p) => tierRank(p.tier as TierId))) : -1;
    if (handsOnOption && tierRank(handsOnOption.id) > painsRank) {
      reasons.push(
        selected.length > 0
          ? `Your pains fit ${tiers[painsRank].name}, but you want to ${handsOnOption.phrase}, which is in ${tier.name}.`
          : `You want to ${handsOnOption.phrase}, which is in ${tier.name}.`,
      );
    }

    let summary: string;
    if (selected.length === 0) {
      summary = `${tier.name} fits how hands-on you want the training to be.`;
    } else if (selected.length === 1) {
      summary = `${tier.name} covers the area you picked.`;
    } else if (selected.length === 2) {
      summary = `${tier.name} covers both of the areas you picked.`;
    } else {
      summary = `${tier.name} covers all ${selected.length} of the areas you picked.`;
    }

    return { tier, needsExpert, reasons, summary };
  }

  /** Selected pains that the given tier does not cover. */
  function uncoveredPains(tierId: TierId, painIds: string[]): Pain[] {
    return packagePains(painIds).filter((p) => !tierCoversPain(tierId, p));
  }

  function deliveryLabel(id: string): string {
    return deliveryOptions.find((d) => d.id === id)?.label ?? "Not chosen";
  }

  /**
   * total = base price
   *       + max(0, headcount - included seats) * per-person price
   *       + delivery fee (only for in-person delivery)
   * The same rule runs in the database (submit_request), which is the one that counts
   * for a saved request. If you change this, change that too.
   */
  function calculatePrice(tierId: TierId, deliveryId: string, headcount: number): PriceBreakdown {
    const tier = getTier(tierId);
    if (!tier) throw new Error(`Unknown package: ${tierId}`);
    const extra = extraSeats(tier, headcount);
    const seatFee = roundMoney(extra * tier.perSeatAbove);
    const delivery = deliveryId === IN_PERSON_DELIVERY_ID ? tier.deliveryFee : 0;
    return {
      base: tier.basePrice,
      extraSeats: extra,
      seatFee,
      delivery,
      total: roundMoney(tier.basePrice + seatFee + delivery),
      headcountNote: headcountNote(tier, headcount),
      addOnsNote: COPY.addOnsNote,
    };
  }

  return {
    catalog,
    getTier,
    getAllInclusions,
    availableAddOns,
    tierCoversPain,
    recommend,
    uncoveredPains,
    deliveryLabel,
    calculatePrice,
  };
}

export type Blueprint = ReturnType<typeof createBlueprint>;
