// Clearly fictional requests so the admin list isn't empty. Prices are worked
// out from the package data, not typed in.

import type { DELIVERY_OPTIONS, TierId } from "./blueprint-data";
import { priceFor, type QuoteRequest } from "./requests";

type Delivery = (typeof DELIVERY_OPTIONS)[number]["id"];

function sample(
  id: string,
  company: string,
  contact: string,
  fields: {
    type: QuoteRequest["type"];
    status: QuoteRequest["status"];
    date: string;
    team: string;
    headcount: number;
    goals: string[];
    tier: TierId;
    delivery: Delivery;
    aiUse: string;
    notes?: string;
    addOns?: string[];
    consultantNotes?: string;
  },
): QuoteRequest {
  const slug = company.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-+$/, "");
  return {
    id,
    type: fields.type,
    source: "summary",
    createdAt: `${fields.date}T15:00:00.000Z`,
    status: fields.status,
    contactName: contact,
    contactEmail: `${contact.split(" ")[0].toLowerCase()}@${slug}.example`,
    contactPhone: "",
    expertMessage: "",
    company,
    team: fields.team,
    headcount: fields.headcount,
    goals: fields.goals,
    notes: fields.notes ?? "",
    aiUse: fields.aiUse,
    delivery: fields.delivery,
    tier: fields.tier,
    startingPrice: priceFor(fields.tier, fields.delivery, fields.headcount),
    addOns: fields.addOns ?? [],
    consultantNotes: fields.consultantNotes ?? "",
  };
}

export const SAMPLE_REQUESTS: QuoteRequest[] = [
  sample("sample-a", "Sample Co. A", "Jordan Example", {
    type: "reserved",
    status: "Contacted",
    date: "2026-10-05",
    team: "Marketing",
    headcount: 4,
    goals: ["writing", "video"],
    tier: "silver",
    delivery: "virtual",
    aiUse: "A few people try tools like ChatGPT",
    notes: "We'd like examples that suit social media content.",
  }),
  sample("sample-b", "Sample Co. B", "Riley Placeholder", {
    type: "reserved",
    status: "New",
    date: "2026-10-04",
    team: "Operations",
    headcount: 12,
    goals: ["ai-basics", "custom-chatbot"],
    tier: "gold",
    delivery: "in-person",
    aiUse: "Not using AI yet",
  }),
  sample("sample-c", "Sample Co. C", "Casey Demo", {
    type: "call",
    status: "Confirmed",
    date: "2026-10-01",
    team: "Customer Service",
    headcount: 5,
    goals: ["ai-basics", "chatbot-basics"],
    tier: "silver",
    delivery: "virtual",
    aiUse: "We use AI regularly",
    addOns: ["industry"],
    consultantNotes: "Agreed to add an industry examples workshop.",
  }),
  sample("sample-d", "Sample Co. D", "Morgan Test", {
    type: "reserved",
    status: "Lost",
    date: "2026-09-26",
    team: "Sales",
    headcount: 3,
    goals: ["images"],
    tier: "bronze",
    delivery: "virtual",
    aiUse: "Not using AI yet",
  }),
  sample("sample-e", "Sample Co. E", "Taylor Sample", {
    type: "call",
    status: "Contacted",
    date: "2026-09-24",
    team: "HR",
    headcount: 8,
    goals: ["ai-basics", "writing"],
    tier: "bronze",
    delivery: "virtual",
    aiUse: "A few people try tools like ChatGPT",
    notes: "Larger group than the standard package covers.",
  }),
  sample("sample-f", "Sample Co. F", "Avery Fictional", {
    type: "reserved",
    status: "New",
    date: "2026-09-22",
    team: "Leadership",
    headcount: 6,
    goals: ["opportunities", "marketing"],
    tier: "gold",
    delivery: "in-person",
    aiUse: "We use AI regularly",
  }),
];
