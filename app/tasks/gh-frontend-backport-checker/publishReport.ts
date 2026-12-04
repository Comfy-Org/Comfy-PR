import { logger } from "@/src/logger";
import { fitSlackMarkdown } from "./fitSlackMarkdown";

/** Sends the report if changed, retrying once at half size on `msg_too_long`; returns the message to store. */
export async function publishReport({
  fullReport,
  previousText,
  upsert,
}: {
  fullReport: string;
  previousText: string | undefined;
  upsert: (markdown: string) => Promise<{ channel: string; url: string }>;
}) {
  const report = fitSlackMarkdown(fullReport);
  if (report.trim() === previousText?.trim()) return null;
  const msg = await upsert(report).catch((e: unknown) => {
    if ((e as { data?: { error?: string } })?.data?.error !== "msg_too_long") throw e;
    logger.warn("Slack msg_too_long on the release report, retrying at half size");
    return upsert(fitSlackMarkdown(fullReport, 5500));
  });
  return { text: report, channel: msg.channel, url: msg.url };
}
