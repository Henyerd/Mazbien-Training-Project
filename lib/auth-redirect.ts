/** Where to go after signing in or up. Only links to pages on this site are followed. */
export function safeNext(next: string | string[] | undefined, fallback: string): string {
  return typeof next === "string" && /^\/(?!\/)/.test(next) ? next : fallback;
}
