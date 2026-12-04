/** Returns a copy ordered least recently checked first (never checked = 0), ties newest `created_at` first. */
export function orderReleasesForRun<T extends { html_url: string; created_at: string }>(
  releases: readonly T[],
  lastCheckedAt: ReadonlyMap<string, number>,
): T[] {
  const checkedAt = (r: T) => lastCheckedAt.get(r.html_url) ?? 0;
  return [...releases].sort(
    (a, b) => checkedAt(a) - checkedAt(b) || +new Date(b.created_at) - +new Date(a.created_at),
  );
}
