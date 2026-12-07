// GET /api/catalog: the active packages, prices, pains, add-ons and delivery
// options. Public: anyone can see the menu, as on the Packages page. Read-only.

import { getCatalog } from "@/lib/catalog";
import { json, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    return json(await getCatalog());
  } catch (error) {
    return serverError("GET /api/catalog", error);
  }
}
