import { z } from "zod"

export const LEETCODE_MAX_IMPORT_BYTES = 2 * 1024 * 1024

const submissionEntrySchema = z.object({
  timestamp: z.union([z.number(), z.string().min(1)]),
  statusDisplay: z.string().optional(),
})

export const leetCodeArchiveSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, "Username is required in the LeetCode JSON.")
      .max(64),
    displayName: z.string().trim().max(80).optional(),
    year: z.number().int().min(2015).max(2100).optional(),
    submissionCalendar: z
      .union([
        z.string(),
        z.record(z.string(), z.number().int().min(0)),
      ])
      .optional(),
    submissions: z.array(submissionEntrySchema).max(50_000).optional(),
    easySolved: z.number().int().min(0).optional(),
    mediumSolved: z.number().int().min(0).optional(),
    hardSolved: z.number().int().min(0).optional(),
    totalSolved: z.number().int().min(0).optional(),
  })
  .refine(
    (data) =>
      data.submissionCalendar !== undefined ||
      (data.submissions !== undefined && data.submissions.length > 0),
    {
      message:
        "Include either a submissionCalendar object or a non-empty submissions array.",
    }
  )

export type LeetCodeArchiveInput = z.infer<typeof leetCodeArchiveSchema>

export function parseLeetCodeArchiveJson(rawText: string): LeetCodeArchiveInput {
  if (rawText.length > LEETCODE_MAX_IMPORT_BYTES) {
    throw new Error("File exceeds the 2 MB local import limit.")
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new Error("Invalid JSON file. Please upload valid LeetCode JSON.")
  }

  const result = leetCodeArchiveSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error(
      result.error.issues[0]?.message ?? "Invalid LeetCode archive format."
    )
  }
  return result.data
}

