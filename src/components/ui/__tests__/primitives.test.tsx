import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AppLink } from "@/components/ui/app-link"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { alignCalendarWeeks, computeCommitDensityPercent, Heatmap } from "@/components/ui/heatmap"
import { MotionBox } from "@/components/ui/motion-box"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"
import { MotionProvider } from "@/components/providers/motion-provider"

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { alt, src } = props
    return <span role="img" aria-label={String(alt ?? "")} data-src={String(src ?? "")} />
  },
}))

describe("Sanctioned UI primitives", () => {
  it("renders semantic layout and typography primitives", () => {
    render(
      <MotionProvider>
        <Container as="main" size="md">
          <Stack gap="md">
            <Heading level={1}>Yearbits Title</Heading>
            <Text size="sm" tone="muted">
              Supporting summary copy
            </Text>
            <Flex gap="sm">
              <Grid columns={2}>
                <MotionBox preset="fadeUp">Animated slot</MotionBox>
                <Button type="button" disabled>
                  Disabled button
                </Button>
              </Grid>
            </Flex>
            <AppLink href="/about">Internal link</AppLink>
            <AppLink href="https://example.com" external>
              External link
            </AppLink>
          </Stack>
        </Container>
      </MotionProvider>
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Yearbits Title" })
    ).toBeInTheDocument()
    expect(screen.getByText("Supporting summary copy")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Disabled button" })).toBeDisabled()
    expect(screen.getByRole("link", { name: "Internal link" })).toHaveAttribute(
      "href",
      "/about"
    )
    expect(screen.getByRole("link", { name: "External link" })).toHaveAttribute(
      "rel",
      "noopener noreferrer"
    )
  })

  it("renders Heatmap with accessible cells and distinct unknown/future states", () => {
    render(
      <Heatmap
        label="Sample activity heatmap"
        summaryText="3 sample days"
        points={[
          { x: "2026-01-01", y: 0, level: 0 },
          { x: "2026-01-02", y: null, level: "unknown" },
          { x: "2026-01-03", y: null, level: "future" },
        ]}
      />
    )

    expect(screen.getByRole("grid", { name: "Sample activity heatmap" })).toBeInTheDocument()
    expect(
      screen.getByRole("gridcell", { name: "2026-01-01: 0 contributions" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("gridcell", { name: "2026-01-02: coverage unknown" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("gridcell", { name: "2026-01-03: upcoming date" })
    ).toBeInTheDocument()
    expect(screen.getByText("3 sample days")).toBeInTheDocument()
  })

  it("aligns UTC dates to exact Sun-Sat weekday rows and increases density per commit count", () => {
    const days2026 = Array.from({ length: 337 }, (_, i) => {
      const dt = new Date(Date.UTC(2026, 0, 1 + i))
      const iso = dt.toISOString().slice(0, 10)
      return { x: iso, y: iso === "2026-12-03" ? 15 : 1, level: 1 as const }
    })
    const weeks = alignCalendarWeeks(days2026)
    // Jan 1, 2026 is Thursday -> index 4 (Sun=0..Sat=6)
    expect(weeks[0]?.[0]).toBeNull()
    expect(weeks[0]?.[4]?.x).toBe("2026-01-01")
    // Dec 3, 2026 is also Thursday -> index 4
    const dec3Week = weeks.find((week) => week.some((p) => p?.x === "2026-12-03"))
    expect(dec3Week?.[4]?.x).toBe("2026-12-03")

    // Increasing commits monotonically increases red density even with a high max
    const d1 = computeCommitDensityPercent(1, 60)
    const d5 = computeCommitDensityPercent(5, 60)
    const d15 = computeCommitDensityPercent(15, 60)
    const d60 = computeCommitDensityPercent(60, 60)
    expect(d1).toBeLessThan(d5)
    expect(d5).toBeLessThan(d15)
    expect(d15).toBeLessThan(d60)
  })
})

