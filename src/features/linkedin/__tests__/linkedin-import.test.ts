import { describe, expect, it } from "vitest";
import {
  buildLinkedInRecapFromArchive,
  parseLinkedInCsv,
} from "../index";

describe("parseLinkedInCsv", () => {
  it("parses Shares.csv Date column into UTC activities", () => {
    const csv = [
      "Date,ShareLink,ShareCommentary",
      "2026-01-15 10:00:00,https://linkedin.com/feed/1,Hello",
      "2026-02-20 14:30:00,https://linkedin.com/feed/2,World",
    ].join("\n");

    const parsed = parseLinkedInCsv(csv, "share", "career_user");
    expect(parsed.username).toBe("career_user");
    expect(parsed.activities).toHaveLength(2);
    expect(parsed.activities[0]).toEqual({ date: "2026-01-15", kind: "share" });
  });

  it("parses Connections.csv Connected On column", () => {
    const csv = [
      "First Name,Last Name,Connected On",
      "Ada,Lovelace,12 Mar 2026",
    ].join("\n");

    const parsed = parseLinkedInCsv(csv, "connection");
    expect(parsed.activities[0]).toEqual({
      date: "2026-03-12",
      kind: "connection",
    });
  });

  it("throws when Date or Connected On column is missing", () => {
    const csv = "Name,Title\nAda,Engineer";
    expect(() => parseLinkedInCsv(csv)).toThrow(/Date or Connected On/);
  });
});

describe("buildLinkedInRecapFromArchive", () => {
  it("builds a valid UTC Recap with scenes", () => {
    const archive = parseLinkedInCsv(
      "Date,ShareCommentary\n2026-04-01,Post 1\n2026-04-02,Post 2",
      "share",
      "career_user",
    );

    const recap = buildLinkedInRecapFromArchive(
      archive,
      2026,
      new Date("2026-12-01T00:00:00Z"),
    );

    expect(recap.platform).toBe("linkedin");
    expect(recap.profile.username).toBe("career_user");
    expect(recap.metrics.find((m) => m.id === "annual-contributions")?.value).toBe(2);
    expect(recap.scenes.length).toBeGreaterThanOrEqual(5);
  });
});

