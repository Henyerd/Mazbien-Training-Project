// All package, goal, and pricing data lives here. Pages import from this file.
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

export interface Goal {
  id: string;
  label: string;
  /** The inclusion that covers this goal, or null if no package covers it. */
  inclusion: string | null;
  tier: TierId | "expert";
}

export const GOALS: Goal[] = [
  { id: "ai-basics", label: "Understand what AI is and how to use it safely", inclusion: "Introduction to AI", tier: "bronze" },
  { id: "images", label: "Create images and visuals with AI", inclusion: "AI Art & Image Creation", tier: "bronze" },
  { id: "writing", label: "Write better content with AI", inclusion: "Creative Storytelling with AI", tier: "bronze" },
  { id: "video", label: "Create videos with AI", inclusion: "AI Video Creation", tier: "silver" },
  { id: "audio", label: "Produce audio or podcast content", inclusion: "AI Audio & Podcast Creation", tier: "silver" },
  { id: "chatbot-basics", label: "Understand chatbots and AI assistants", inclusion: "Introduction to Chatbots", tier: "silver" },
  { id: "custom-chatbot", label: "Build our own custom chatbot", inclusion: "Build a Custom Chatbot", tier: "gold" },
  { id: "website", label: "Build or update a website with AI", inclusion: "Website Creation with AI", tier: "gold" },
  { id: "marketing", label: "Run marketing content at scale", inclusion: "AI Content Creation", tier: "gold" },
  { id: "opportunities", label: "Use AI to find new business opportunities", inclusion: "Digital Entrepreneurship", tier: "gold" },
  { id: "advanced", label: "AI agents, governance, policy, or company data", inclusion: null, tier: "expert" },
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
  samplePricesNote: "Prices are sample placeholders. All prices are in CAD.",
};
