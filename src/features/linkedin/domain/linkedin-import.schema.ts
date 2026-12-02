import { z } from "zod";

export const LINKEDIN_MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB

export const linkedInActivitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: z.enum(["share", "comment", "reaction", "connection"]),
});

export const linkedInArchiveSchema = z.object({
  username: z.string().min(1).default("linkedin-member"),
  displayName: z.string().optional(),
  year: z.number().int().min(2003).max(2100).optional(),
  activities: z.array(linkedInActivitySchema).min(1),
});

export type LinkedInActivity = z.infer<typeof linkedInActivitySchema>;
export type LinkedInArchiveInput = z.infer<typeof linkedInArchiveSchema>;

function toUtcDateKey(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(
    /[zZ]|[+-]\d{2}:?\d{2}$/.test(trimmed) ? trimmed : `${trimmed} UTC`,
  );
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const d = String(parsed.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Parses a LinkedIn Data Export CSV (e.g., Shares.csv, Comments.csv, Reactions.csv, Connections.csv)
 * into normalized UTC activities.
 */
export function parseLinkedInCsv(
  rawText: string,
  defaultKind: LinkedInActivity["kind"] = "share",
  username = "linkedin-member",
): LinkedInArchiveInput {
  if (new Blob([rawText]).size > LINKEDIN_MAX_IMPORT_BYTES) {
    throw new Error("LinkedIn CSV file exceeds the 2 MB local import limit.");
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    throw new Error("CSV file must include a header row and at least one data row.");
  }

  const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
  const dateIdx = headers.findIndex(
    (h) => h === "date" || h === "connected on" || h === "created at" || h === "timestamp",
  );

  if (dateIdx === -1) {
    throw new Error(
      "Could not find a Date or Connected On column in the LinkedIn CSV.",
    );
  }

  const activities: LinkedInActivity[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    const rawDate = cols[dateIdx] ?? "";
    const dateKey = toUtcDateKey(rawDate);
    if (dateKey) {
      activities.push({ date: dateKey, kind: defaultKind });
    }
  }

  if (activities.length === 0) {
    throw new Error("No valid UTC dates were found in the LinkedIn CSV.");
  }

  return linkedInArchiveSchema.parse({
    username,
    activities,
  });
}

