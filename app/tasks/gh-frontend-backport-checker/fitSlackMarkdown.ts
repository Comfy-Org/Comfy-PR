/** Report length as Slack stores it, with emoji expanded to `:name:` and link URLs wrapped in `<>`. */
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
