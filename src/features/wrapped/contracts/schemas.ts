import { z } from "zod"

import { DEFAULT_TIMEZONE, SCHEMA_VERSION } from "@/config/app"
import { PLATFORM_IDS } from "@/features/wrapped/contracts/provider"
import type { Recap } from "@/features/wrapped/contracts/recap"

export const platformIdSchema = z.enum(PLATFORM_IDS)

export const coverageSchema = z.enum(["complete", "partial", "unavailable"])

export const periodSchema = z.object({
  year: z.number().int().min(1970).max(9999),
  start: z.string().datetime(),
  endExclusive: z.string().datetime(),
  asOf: z.string().datetime(),
  timezone: z.literal(DEFAULT_TIMEZONE),
  isYearToDate: z.boolean(),
})

export const recapRequestSchema = z.object({
  platform: platformIdSchema,
  username: z.string().trim().min(1).max(128),
  period: periodSchema,
  visibility: z.literal("public"),
})

export const metricSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.union([z.number(), z.string(), z.null()]),
  unit: z.string().min(1).optional(),
  coverage: coverageSchema,
  source: z.string().min(1),
  definition: z.string().min(1),
})

export const publicProfileSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().optional(),
  profileUrl: z.string().url(),
})

export const seriesPointSchema = z.object({
  x: z.string().min(1),
  y: z.union([z.number(), z.null()]),
  level: z
    .union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal("unknown"),
      z.literal("future"),
    ])
    .optional(),
  label: z.string().optional(),
})

export const dataSeriesSchema = z.object({
  label: z.string().min(1),
  points: z.array(seriesPointSchema),
})

export const breakdownItemSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.number(), z.null()]),
  unit: z.string().min(1).optional(),
  coverage: coverageSchema,
})

export const sceneSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string().min(1),
    kind: z.literal("hero"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    badge: z.string().optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("metric"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    metricIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("chart"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    seriesId: z.string().min(1),
    chartType: z.enum(["bar", "line", "area"]).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("heatmap"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    seriesId: z.string().min(1),
    metricIds: z.array(z.string().min(1)).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("breakdown"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    items: z.array(breakdownItemSchema),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("message"),
    title: z.string().min(1),
    description: z.string().min(1),
    tone: z.enum(["neutral", "info", "warning"]).optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal("summary"),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    metricIds: z.array(z.string().min(1)),
  }),
])

export const recapSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  algorithmVersion: z.string().min(1),
  platform: platformIdSchema,
  profile: publicProfileSchema,
  period: periodSchema,
  coverage: coverageSchema,
  generatedAt: z.string().datetime(),
  metrics: z.array(metricSchema),
  series: z.record(z.string(), dataSeriesSchema),
  scenes: z.array(sceneSchema),
  warnings: z.array(z.string()),
})

/**
 * Runtime validation helper for serialized Recap payloads.
 */
export function validateRecap(input: unknown): Recap {
  return recapSchema.parse(input)
}

