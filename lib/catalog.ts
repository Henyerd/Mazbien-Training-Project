// Reads packages, pricing rules, pains, add-ons and delivery options from Supabase.
// Server only: layouts call getCatalog() and hand the result to the browser
// through BlueprintProvider. Mazbien changes these tables in Supabase, so
// there is no cache: every page view reads the current prices.

import { cache } from "react";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { AddOn, Catalog, DeliveryOption, Pain, PainKind, Tier } from "./blueprint-data";

interface PackageRow {
  id: string;
  name: string;
  tagline: string;
  length_days: number;
  inclusions: string[];
  inclusion_details: string[] | null;
}
interface PricingRuleRow {
  tier: string;
  base_price: number | string;
  included_seats: number;
  per_seat_above: number | string;
  delivery_fee: number | string;
}
interface PainRow {
  id: string;
  label: string;
  package_id: string | null;
  fixed_by: string | null;
  kind: PainKind;
}
interface AddOnRow {
  id: string;
  label: string;
  price: number | string;
  included_in_package_id: string | null;
}
interface DeliveryRow {
  id: string;
  label: string;
}

function fail(what: string, message: string): never {
  throw new Error(`Could not load ${what} from the database: ${message}`);
}

/** Deduplicated within one render, so a layout and a page can both call it. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  // Read at request time, never while the site is being built.
  await connection();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase isn't set up: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are missing.",
    );
  }

  // Visitors aren't signed in and this data is public, so a plain client is enough.
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Never reuse an old answer: price changes should show on the next page view.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });

  const [packages, rules, pains, addOns, delivery] = await Promise.all([
    supabase.from("packages").select("*").eq("is_active", true).order("rank"),
    supabase.from("pricing_rules").select("*"),
    supabase.from("pains").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("add_ons").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("delivery_options").select("*").eq("is_active", true).order("sort_order"),
  ]);

  if (packages.error) fail("packages", packages.error.message);
  if (rules.error) fail("pricing rules", rules.error.message);
  if (pains.error) fail("pains", pains.error.message);
  if (addOns.error) fail("add-ons", addOns.error.message);
  if (delivery.error) fail("delivery options", delivery.error.message);

  const ruleByTier = new Map((rules.data as PricingRuleRow[]).map((r) => [r.tier, r]));

  const tiers: Tier[] = (packages.data as PackageRow[])
    // A package with no pricing rule can't be priced (the database refuses it too), so leave it out.
    .filter((p) => ruleByTier.has(p.id))
    .map((p) => {
      const rule = ruleByTier.get(p.id) as PricingRuleRow;
      return {
        id: p.id,
        name: p.name,
        tagline: p.tagline,
        lengthDays: p.length_days,
        basePrice: Number(rule.base_price),
        includedSeats: rule.included_seats,
        perSeatAbove: Number(rule.per_seat_above),
        deliveryFee: Number(rule.delivery_fee),
        inclusions: p.inclusions,
        inclusionDetails: p.inclusion_details ?? [],
      };
    });
  if (tiers.length === 0) fail("packages", "there are no active packages with a pricing rule");

  const tierIds = new Set(tiers.map((t) => t.id));

  const painList: Pain[] = (pains.data as PainRow[])
    // A pain whose package has been switched off can't be recommended, so leave it out.
    .filter((p) => p.package_id === null || tierIds.has(p.package_id))
    .map((p) => ({
      id: p.id,
      label: p.label,
      inclusion: p.fixed_by,
      tier: p.package_id,
      kind: p.kind,
    }));

  const addOnList: AddOn[] = (addOns.data as AddOnRow[]).map((a) => ({
    id: a.id,
    label: a.label,
    price: Number(a.price),
    includedInTier: a.included_in_package_id,
  }));

  const deliveryOptions: DeliveryOption[] = (delivery.data as DeliveryRow[]).map((d) => ({
    id: d.id,
    label: d.label,
  }));
  if (deliveryOptions.length === 0) fail("delivery options", "there are no active options");

  return { tiers, pains: painList, addOns: addOnList, deliveryOptions };
});
