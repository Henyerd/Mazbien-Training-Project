// All package, pain, and pricing data lives here. Pages import from this file.
// Prices are sample placeholders in CAD.

export const CURRENCY = "CAD";
export const INCLUDED_HEADCOUNT = 5; // base price covers 1 to 5 people
export const ADD_ON_PRICE = 75;

export type TierId = "bronze" | "silver" | "gold";

export interface Tier {
  id: TierId;
  name: string;
  tagline: string;
  lengthDays: number;
  basePrice: number;
  /** Inclusions added at this tier. Tiers are cumulative. */
  inclusions: string[];
}

// Ordered lowest to highest.
export const TIERS: Tier[] = [
  {
    id: "bronze",
    name: "Bronze",
    tagline: "Perfect for teams new to AI",
    lengthDays: 3,
    basePrice: 135,
    inclusions: [
      "Introduction to AI",
      "AI Art & Image Creation",
      "Creative Storytelling with AI",
      "Certificate of Participation",
    ],
  },
  {
    id: "silver",
    name: "Silver",
    tagline: "Build and create with AI tools",
    lengthDays: 5,
    basePrice: 225,
    inclusions: [
      "AI Video Creation",
      "AI Audio & Podcast Creation",
      "Introduction to Chatbots",
      "Mini Project & Showcase",
    ],
  },
  {
    id: "gold",
    name: "Gold",
    tagline: "Develop real-world AI skills",
    lengthDays: 10,
    basePrice: 395,
    inclusions: [
      "Build a Custom Chatbot",
      "Website Creation with AI",
      "AI Content Creation",
      "Digital Entrepreneurship",
      "Major Project Showcase",
    ],
  },
];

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

export const PAINS: Pain[] = [
  { id: "writing", label: "Writing emails, reports and documents", inclusion: "Creative Storytelling with AI", tier: "bronze", kind: "package" },
  { id: "visuals", label: "Making visuals for presentations or social media", inclusion: "AI Art & Image Creation", tier: "bronze", kind: "package" },
  { id: "video", label: "Producing video content", inclusion: "AI Video Creation", tier: "silver", kind: "package" },
  { id: "audio", label: "Audio, podcasts or voiceovers", inclusion: "AI Audio & Podcast Creation", tier: "silver", kind: "package" },
  { id: "customer-questions", label: "Answering the same customer questions over and over", inclusion: "Build a Custom Chatbot", tier: "gold", kind: "package" },
  { id: "website", label: "Keeping our website up to date", inclusion: "Website Creation with AI", tier: "gold", kind: "package" },
  { id: "marketing", label: "Keeping up with marketing content", inclusion: "AI Content Creation", tier: "gold", kind: "package" },
  { id: "opportunities", label: "Finding new business opportunities", inclusion: "Digital Entrepreneurship", tier: "gold", kind: "package" },
  { id: "expert", label: "Automating whole workflows or working with company data", inclusion: null, tier: null, kind: "expert" },
  { id: "other", label: "Something else", inclusion: null, tier: null, kind: "other" },
];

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
  id: "virtual" | "in-person";
  label: string;
  fee: number;
}

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: "virtual", label: "Virtual", fee: 0 },
  { id: "in-person", label: "In-person at Mazbien headquarters", fee: 400 },
];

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

// Sample add-ons a consultant can apply on the admin side. `inclusion` is the
// package module an add-on repeats: it is hidden for any tier that already includes it.
export const ADD_ONS: { id: string; label: string; price: number; inclusion: string | null }[] = [
  { id: "chatbots", label: "Introduction to Chatbots (single module)", price: ADD_ON_PRICE, inclusion: "Introduction to Chatbots" },
  { id: "video", label: "AI Video Creation (single module)", price: ADD_ON_PRICE, inclusion: "AI Video Creation" },
  { id: "website", label: "Website Creation with AI (single module)", price: ADD_ON_PRICE, inclusion: "Website Creation with AI" },
  { id: "content", label: "AI Content Creation (single module)", price: ADD_ON_PRICE, inclusion: "AI Content Creation" },
  { id: "industry", label: "Industry-specific examples workshop", price: ADD_ON_PRICE, inclusion: null },
];

export const COPY = {
  headcountNote:
    "Pricing shown covers up to 5 people. Your consultant will confirm pricing for your team size.",
  addOnsNote: "Your consultant may tailor this with add-ons for your industry.",
  dataSafetyNote: "A Mazbien expert can walk you through keeping your data safe.",
  samplePricesNote: "Prices are sample placeholders. All prices are in CAD.",
};
