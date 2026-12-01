import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AppLink } from "@/components/ui/app-link"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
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
})

