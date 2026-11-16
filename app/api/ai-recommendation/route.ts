// POST /api/ai-recommendation: an AI-written package proposal and explanation
// from a signed-in client's free-text answers. The only place Claude is called,
// and it is called from here, on the server. See lib/ai-handler.ts for the rules.

import { cookies } from "next/headers";
import { callModel } from "@/lib/anthropic-call";
import { createAiHandler } from "@/lib/ai-handler";
import { getCatalog } from "@/lib/catalog";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  // Runs as the signed-in person (their cookies), so the database's own rules apply to everything below.
  const supabase = createClient(await cookies());

  const handler = createAiHandler({
    getUser: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user ? { id: data.user.id } : null;
    },
    getCatalog,
    loadProposal: async (userId, hash) => {
      const { data, error } = await supabase
        .from("ai_proposals")
        .select("tier, rationale")
        .eq("user_id", userId)
        .eq("inputs_hash", hash)
        .maybeSingle();
      if (error) throw new Error(`reading ai_proposals failed: ${error.message}`);
      return data as { tier: string | null; rationale: string | null } | null;
    },
    countSince: async (userId, sinceIso) => {
      const { count, error } = await supabase
        .from("ai_proposals")
        .select("inputs_hash", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", sinceIso);
      if (error) throw new Error(`counting ai_proposals failed: ${error.message}`);
      return count ?? 0;
    },
    saveProposal: async (userId, hash, proposal) => {
      const { error } = await supabase.from("ai_proposals").insert({
        user_id: userId,
        inputs_hash: hash,
        tier: proposal?.tier ?? null,
        rationale: proposal?.rationale ?? null,
      });
      // Two requests for the same answers at once: the first one's row is as good as ours.
      if (error && error.code !== "23505") throw new Error(`saving ai_proposals failed: ${error.message}`);
    },
    callModel,
    dailyLimit: Number(process.env.AI_DAILY_LIMIT) || 10,
    enabled: process.env.AI_RECOMMENDATIONS_ENABLED !== "false",
  });
  return handler(request);
}
