/**
 * Length of a report as Slack stores it: each emoji becomes its `:name:` (about 13 chars) and each
 * link's URL gains `<>`. chat.update rejects a markdown block once this stored form passes ~12k
 * even when the raw markdown is shorter (a 10.8k-char v1.61.9 report stored as ~12.5k).
 */
export function slackStoredLength(markdown: string): number {
  const emoji = markdown.match(/\p{Extended_Pictographic}/gu)?.length ?? 0;
  const links = markdown.match(/\]\(/g)?.length ?? 0;
  return markdown.length + emoji * 12 + links * 2;
}

/** Drops trailing lines so the report's Slack-stored form fits one markdown block, noting how many were cut. */
export function fitSlackMarkdown(markdown: string, limit = 11000): string {
  if (slackStoredLength(markdown) <= limit) return markdown;
  const lines = markdown.trimEnd().split("\n");
  const kept: string[] = [];
  let length = 0;
  const note = (n: number) => `\n_…and ${n} more not shown (Slack message size limit)_\n`;
  const reserve = slackStoredLength(note(lines.length));
  for (const line of lines) {
    const size = slackStoredLength(line) + 1;
    if (length + size + reserve > limit) break;
    kept.push(line);
    length += size;
  }
  const dropped = lines.slice(kept.length).filter((l) => l.trim()).length;
  return kept.join("\n").trimEnd() + "\n" + note(dropped);
}
