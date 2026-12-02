import { describe, expect, it } from "vitest";
import {
  LEETCODE_MAX_IMPORT_BYTES,
  buildLeetCodeRecapFromArchive,
  parseLeetCodeArchiveJson,
} from "../index";

describe("parseLeetCodeArchiveJson", () => {
  it("parses submissionCalendar as an object", () => {
    const raw = JSON.stringify({
      username: "algo_user",
      submissionCalendar: {
        "2026-01-15": 3,
        "2026-01-16": 2,
      },
      easySolved: 10,
      mediumSolved: 5,
      hardSolved: 1,
    });

    const parsed = parseLeetCodeArchiveJson(raw);
    expect(parsed.username).toBe("algo_user");
    expect(parsed.easySolved).toBe(10);
  });

  it("parses submissionCalendar as a JSON string", () => {
    const raw = JSON.stringify({
      username: "algo_user",
      submissionCalendar: JSON.stringify({
        "2026-02-01": 4,
      }),
    });

    const parsed = parseLeetCodeArchiveJson(raw);
    expect(parsed.submissionCalendar).toBeTypeOf("string");
  });

  it("rejects payloads exceeding LEETCODE_MAX_IMPORT_BYTES", () => {
    const oversized = "a".repeat(LEETCODE_MAX_IMPORT_BYTES + 1);
    expect(() => parseLeetCodeArchiveJson(oversized)).toThrow();
  });

  it("rejects invalid JSON", () => {
    expect(() => parseLeetCodeArchiveJson("{not-json")).toThrow();
  });
});

describe("buildLeetCodeRecapFromArchive", () => {
  it("builds a valid UTC Recap with scenes from submissionCalendar", () => {
    const archive = parseLeetCodeArchiveJson(
      JSON.stringify({
        username: "algo_user",
        displayName: "Algo User",
        easySolved: 20,
        mediumSolved: 15,
        hardSolved: 5,
        totalSolved: 40,
        submissionCalendar: {
          "2026-03-01": 4,
          "2026-03-02": 6,
          "2026-04-10": 5,
        },
      }),
    );

    const recap = buildLeetCodeRecapFromArchive(
      archive,
      2026,
      new Date("2026-12-01T00:00:00Z"),
    );

    expect(recap.platform).toBe("leetcode");
    expect(recap.profile.username).toBe("algo_user");
    const totalMetric = recap.metrics.find((m) => m.id === "annual-contributions");
    const activeDaysMetric = recap.metrics.find((m) => m.id === "active-days");
    expect(totalMetric?.value).toBe(15);
    expect(activeDaysMetric?.value).toBe(3);
    expect(recap.scenes.length).toBeGreaterThanOrEqual(4);
  });
});

