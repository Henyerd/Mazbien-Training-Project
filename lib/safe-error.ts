// Turns an error into something safe to write to the server log. Error objects
// from the Google and Anthropic clients carry the request that failed, which
// includes credentials (access tokens, API keys, signed assertions). This
// keeps what helps (what failed, the provider's own explanation, the stack)
// and leaves out the request, and scrubs anything key-shaped from the text.

const SECRET_PATTERNS: [RegExp, string][] = [
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/g, "Bearer [removed]"],
  [/assertion=[^&\s"']+/g, "assertion=[removed]"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[private key removed]"],
  [/ya29\.[A-Za-z0-9._-]+/g, "[access token removed]"],
  [/sk-ant-[A-Za-z0-9_-]+/g, "[api key removed]"],
  [/(x-api-key|authorization)["']?\s*[:=]\s*["']?[^\s"',}]+/gi, "$1: [removed]"],
];

export function scrub(text: string): string {
  return SECRET_PATTERNS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

/** A loggable description of an error: what it was, the provider's explanation, and the stack. */
export function describeError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { error: scrub(String(error)) };
  const e = error as Error & {
    code?: unknown;
    status?: unknown;
    requestID?: unknown;
    error?: unknown;
    response?: { status?: number; data?: unknown };
  };
  let provider: unknown;
  try {
    // Google's client keeps the body on .response.data; Anthropic's on .error.
    const body = e.response?.data ?? e.error;
    provider = body === undefined ? undefined : scrub(JSON.stringify(body));
  } catch {
    provider = "[unreadable]";
  }
  return {
    name: e.name,
    message: scrub(e.message),
    code: e.code,
    status: e.status ?? e.response?.status,
    requestId: e.requestID,
    providerResponse: provider,
    stack: e.stack ? scrub(e.stack) : undefined,
  };
}
