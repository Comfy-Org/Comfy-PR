import { describe, expect, test } from "bun:test";
import { slackStoredLength } from "./fitSlackMarkdown";
import { publishReport } from "./publishReport";

const row = (i: number) =>
  `[fix: a long enough bugfix title (#${i})](https://x.y/${i}) ➡️ _❗ Might need backport_`;
const fullReport = ["**header**", "", ...Array.from({ length: 200 }, (_, i) => row(i))].join("\n");
const slackError = (error: string) => Object.assign(new Error(error), { data: { error } });

function fakeSlack(...failures: string[]) {
  const sent: string[] = [];
  const upsert = async (markdown: string) => {
    sent.push(markdown);
    const error = failures.shift();
    if (error) throw slackError(error);
    return { channel: "C1", url: "https://slack.test/m" };
  };
  return { sent, upsert };
}

describe("publishReport", () => {
  test("retries once at half size on msg_too_long, then does not resend the unchanged report", async () => {
    const slack = fakeSlack("msg_too_long");
    const stored = await publishReport({
      fullReport,
      previousText: undefined,
      upsert: slack.upsert,
    });
    expect(slack.sent).toHaveLength(2);
    expect(slackStoredLength(slack.sent[1]!)).toBeLessThanOrEqual(5500);
    expect(stored).toMatchObject({ text: slack.sent[0], channel: "C1" });

    const next = await publishReport({
      fullReport,
      previousText: stored?.text,
      upsert: slack.upsert,
    });
    expect(next).toBeNull();
    expect(slack.sent).toHaveLength(2);
  });

  test("propagates other Slack errors without retrying", async () => {
    const slack = fakeSlack("channel_not_found");
    await expect(
      publishReport({ fullReport, previousText: undefined, upsert: slack.upsert }),
    ).rejects.toThrow("channel_not_found");
    expect(slack.sent).toHaveLength(1);
  });

  test("gives up after one retry", async () => {
    const slack = fakeSlack("msg_too_long", "msg_too_long");
    await expect(
      publishReport({ fullReport, previousText: undefined, upsert: slack.upsert }),
    ).rejects.toThrow("msg_too_long");
    expect(slack.sent).toHaveLength(2);
  });
});
