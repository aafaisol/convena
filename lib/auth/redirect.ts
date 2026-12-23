/**
 * Only follow a ?next= value that is a path on this site. If `allowedPrefixes` is given the path must start with one of them.
 * Anything else (another site, "//evil.com", backslashes) falls back.
 */
export function getSafeNext(next: string | null | undefined, fallback: string, allowedPrefixes: string[] = []) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  if (allowedPrefixes.length && !allowedPrefixes.some((p) => next === p || next.startsWith(p + "/") || next.startsWith(p + "?"))) return fallback;
  return next;
}
