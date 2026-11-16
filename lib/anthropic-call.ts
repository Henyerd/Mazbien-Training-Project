// Asks Claude for a package proposal. SERVER ONLY: it reads ANTHROPIC_API_KEY
// from the environment, and `import "server-only"` makes the build fail if any
// code that can run in a browser ever imports this file.
//
// The model is told what shape to answer in (structured outputs: a package id
// from the list, plus a rationale). Whatever it returns is still checked by
// lib/ai-validate.ts before anything is used.

import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AiPrompt } from "./ai-prompt";

/** A short classify-and-explain job: Sonnet 5.5 at low effort. Override with ANTHROPIC_MODEL. */
export const DEFAULT_MODEL = "claude-sonnet-5-5";

/** Output budget. Thinking counts toward it, so leave room beyond the ~150-word answer. */
const MAX_TOKENS = 2000;

export class AiRefusalError extends Error {
  constructor(category: string | null) {
    super(`The model declined to answer${category ? ` (${category})` : ""}`);
    this.name = "AiRefusalError";
  }
}

export class AiOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiOutputError";
  }
}

let cached: Anthropic | null = null;
function getClient(): Anthropic {
  // Reads ANTHROPIC_API_KEY (and ANTHROPIC_BASE_URL, used only by tests). No retries: the
  // route has its own deadline, and a retry could double what one request costs.
  cached ??= new Anthropic({ maxRetries: 0, timeout: 9000 });
  return cached;
}

/** Returns the model's parsed JSON answer, unchecked. Throws on any failure. */
export async function callModel(prompt: AiPrompt): Promise<unknown> {
  const started = Date.now();
  const model = process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;

  const response = await getClient().messages.create({
    model,
    max_tokens: MAX_TOKENS,
    system: prompt.system,
    messages: [{ role: "user", content: prompt.user }],
    output_config: {
      effort: "low",
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            tier: { type: "string", enum: prompt.tierIds },
            rationale: { type: "string" },
          },
          required: ["tier", "rationale"],
          additionalProperties: false,
        },
      },
    },
  });

  // What one call costs, for the log (no content): lets you check spend against the monthly limit.
  console.info("[ai] model call", {
    model: response.model,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    ms: Date.now() - started,
    stop: response.stop_reason,
  });

  if (response.stop_reason === "refusal") {
    throw new AiRefusalError(response.stop_details?.category ?? null);
  }
  if (response.stop_reason === "max_tokens") throw new AiOutputError("The answer was cut off");

  const text = response.content.find((block) => block.type === "text");
  if (!text || text.type !== "text") throw new AiOutputError("The answer had no text");
  try {
    return JSON.parse(text.text);
  } catch {
    throw new AiOutputError("The answer was not valid JSON");
  }
}
