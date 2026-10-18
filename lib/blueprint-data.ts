// Settings and wording that stay in code, plus the shapes of the data that
// lives in the database. Packages, pains, add-ons and delivery options (and so
// every price) are read from Supabase: see lib/catalog.ts. Prices are sample
// placeholders in CAD.

export const CURRENCY = "CAD";
export const INCLUDED_HEADCOUNT = 5; // base price covers 1 to 5 people

/** A package id from the database, such as "bronze". */
export type TierId = string;

export interface Tier {
  id: TierId;
  name: string;
  tagline: string;
  lengthDays: number;
  basePrice: number;
  /** Inclusions added at this tier. Tiers are cumulative. */
  inclusions: string[];
}

export type PainKind = "package" | "expert" | "other";

export interface Pain {
  id: string;
  label: string;
  /** The module that fixes this pain, or null if no package covers it. */
  inclusion: string | null;
  /** The package that includes that module. Null for the expert and "something else" pains. */
  tier: TierId | null;
  kind: PainKind;
}

export const MAX_PAINS = 3;

/** What has held the team back from using AI. Context for the consultant only. */
export const BLOCKERS = [
  { id: "start", label: "Don't know where to start" },
  { id: "data-safety", label: "Worried about data safety" },
  { id: "didnt-stick", label: "Tried it and it didn't stick" },
  { id: "no-time", label: "No time to learn" },
  { id: "leadership", label: "Leadership isn't sold yet" },
  { id: "other", label: "Something else" },
];

export const DATA_SAFETY_BLOCKER = "data-safety";

export interface HandsOnOption {
  id: TierId;
  label: string;
  /** Finishes "you want to …" in the recommendation reasons. */
  phrase: string;
}

export const HANDS_ON_OPTIONS: HandsOnOption[] = [
  { id: "bronze", label: "Understand the basics", phrase: "understand the basics" },
  { id: "silver", label: "Make things with AI", phrase: "make things with AI" },
  { id: "gold", label: "Build our own tools", phrase: "build your own tools" },
];

export interface DeliveryOption {
  id: string;
  label: string;
  fee: number;
}

export interface AddOn {
  id: string;
  label: string;
  price: number;
  /** The package that already includes this module, so it isn't offered there or above. Null if none does. */
  includedInTier: TierId | null;
}

/** Everything read from the database that the app needs, in display order. */
export interface Catalog {
  tiers: Tier[]; // lowest package first
  pains: Pain[];
  addOns: AddOn[];
  deliveryOptions: DeliveryOption[];
}

export const TEAM_OPTIONS = [
  "Operations",
  "Marketing",
  "Sales",
  "Customer Service",
  "HR",
  "Finance",
  "Leadership",
  "Other",
];

export const AI_USE_OPTIONS = [
  "Not using AI yet",
  "A few people try tools like ChatGPT",
  "We use AI regularly",
];

export const COPY = {
  headcountNote:
    "Pricing shown covers up to 5 people. Your consultant will confirm pricing for your team size.",
  addOnsNote: "Your consultant may tailor this with add-ons for your industry.",
  dataSafetyNote: "A Mazbien expert can walk you through keeping your data safe.",
  samplePricesNote: "Prices are sample placeholders. All prices are in CAD.",
};
