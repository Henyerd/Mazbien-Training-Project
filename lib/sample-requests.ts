// Clearly fictional requests so the admin list isn't empty. Each one keeps the
// starting price it was quoted, like a real request will once requests are
// saved to the database.

import type { TierId } from "./blueprint-data";
import type { QuoteRequest } from "./requests";

type Delivery = "virtual" | "in-person";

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
    pains: string[];
    painOther?: string;
    blockers?: string[];
    blockerOther?: string;
    handsOn: TierId;
    tier: TierId;
    delivery: Delivery;
    startingPrice: number;
    aiUse: string;
    success?: string;
    tried?: string;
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
    pains: fields.pains,
    painOther: fields.painOther ?? "",
    blockers: fields.blockers ?? [],
    blockerOther: fields.blockerOther ?? "",
    handsOn: fields.handsOn,
    aiUse: fields.aiUse,
    success: fields.success ?? "",
    tried: fields.tried ?? "",
    delivery: fields.delivery,
    tier: fields.tier,
    startingPrice: fields.startingPrice,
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
    pains: ["writing", "video"],
    blockers: ["no-time"],
    handsOn: "silver",
    tier: "silver",
    delivery: "virtual",
    startingPrice: 225,
    aiUse: "A few people try tools like ChatGPT",
    success: "We'd like examples that suit social media content.",
  }),
  sample("sample-b", "Sample Co. B", "Riley Placeholder", {
    type: "reserved",
    status: "New",
    date: "2026-10-04",
    team: "Operations",
    headcount: 12,
    pains: ["customer-questions", "writing"],
    blockers: ["start", "data-safety"],
    handsOn: "gold",
    tier: "gold",
    delivery: "in-person",
    startingPrice: 795,
    aiUse: "Not using AI yet",
  }),
  sample("sample-c", "Sample Co. C", "Casey Demo", {
    type: "call",
    status: "Confirmed",
    date: "2026-10-01",
    team: "Customer Service",
    headcount: 5,
    pains: ["writing", "audio"],
    blockers: ["didnt-stick"],
    handsOn: "silver",
    tier: "silver",
    delivery: "virtual",
    startingPrice: 225,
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
    pains: ["visuals"],
    blockers: ["leadership"],
    handsOn: "bronze",
    tier: "bronze",
    delivery: "virtual",
    startingPrice: 135,
    aiUse: "Not using AI yet",
  }),
  sample("sample-e", "Sample Co. E", "Taylor Sample", {
    type: "call",
    status: "Contacted",
    date: "2026-09-24",
    team: "HR",
    headcount: 8,
    pains: ["writing", "other"],
    painOther: "Translating internal policies into plain language",
    blockers: ["start"],
    handsOn: "bronze",
    tier: "bronze",
    delivery: "virtual",
    startingPrice: 135,
    aiUse: "A few people try tools like ChatGPT",
    success: "Everyone can draft their own routine documents.",
  }),
  sample("sample-f", "Sample Co. F", "Avery Fictional", {
    type: "reserved",
    status: "New",
    date: "2026-09-22",
    team: "Leadership",
    headcount: 6,
    pains: ["opportunities", "marketing"],
    blockers: [],
    handsOn: "gold",
    tier: "gold",
    delivery: "in-person",
    startingPrice: 795,
    aiUse: "We use AI regularly",
  }),
];
